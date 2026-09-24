// High-performance client-side Web Audio engine

let sharedAudioCtx: AudioContext | null = null;

export function getAudioContext(): AudioContext {
  if (!sharedAudioCtx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume();
  }
  return sharedAudioCtx;
}

export async function fileToAudioBuffer(file: File | Blob): Promise<AudioBuffer> {
  const ctx = getAudioContext();
  const arrayBuffer = await file.arrayBuffer();
  // decodeAudioData consumes the buffer, make a copy if needed
  return await ctx.decodeAudioData(arrayBuffer.slice(0));
}

export function formatTime(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return '00:00';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 10);

  if (hrs > 0) {
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
}

/**
 * Encodes an AudioBuffer into standard 16-bit PCM RIFF WAV format
 */
export function audioBufferToWav(
  buffer: AudioBuffer,
  startSec: number = 0,
  endSec: number = buffer.duration,
  fadeInSec: number = 0,
  fadeOutSec: number = 0
): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const startSample = Math.max(0, Math.floor(startSec * sampleRate));
  const endSample = Math.min(buffer.length, Math.floor(endSec * sampleRate));
  const numSamples = Math.max(0, endSample - startSample);

  const bytesPerSample = 2; // 16-bit PCM
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const dataSize = numSamples * blockAlign;
  const headerSize = 44;
  const totalSize = headerSize + dataSize;

  const arrayBuffer = new ArrayBuffer(totalSize);
  const view = new DataView(arrayBuffer);

  // Write RIFF Header
  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeString(view, 8, 'WAVE');

  // "fmt " Sub-chunk
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // Subchunk1Size (16 for PCM)
  view.setUint16(20, 1, true); // AudioFormat (1 for PCM)
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true); // BitsPerSample

  // "data" Sub-chunk
  writeString(view, 36, 'data');
  view.setUint32(40, dataSize, true);

  // Interleave and write 16-bit PCM audio samples
  const channelData: Float32Array[] = [];
  for (let c = 0; c < numChannels; c++) {
    channelData.push(buffer.getChannelData(c));
  }

  const fadeInSamples = Math.floor(fadeInSec * sampleRate);
  const fadeOutSamples = Math.floor(fadeOutSec * sampleRate);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const originalSampleIdx = startSample + i;

    // Apply fade in
    let fadeMultiplier = 1;
    if (fadeInSamples > 0 && i < fadeInSamples) {
      fadeMultiplier = i / fadeInSamples;
    }
    // Apply fade out
    if (fadeOutSamples > 0 && i >= numSamples - fadeOutSamples) {
      fadeMultiplier = Math.min(fadeMultiplier, (numSamples - i) / fadeOutSamples);
    }

    for (let c = 0; c < numChannels; c++) {
      let sample = channelData[c][originalSampleIdx] * fadeMultiplier;
      // Clamp between -1 and 1
      sample = Math.max(-1, Math.min(1, sample));
      // Convert to 16-bit signed integer (-32768 to 32767)
      const intSample = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
      view.setInt16(offset, intSample, true);
      offset += 2;
    }
  }

  return new Blob([view], { type: 'audio/wav' });
}

function writeString(view: DataView, offset: number, string: string) {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}

/**
 * Reverses an AudioBuffer
 */
export function reverseAudioBuffer(buffer: AudioBuffer): AudioBuffer {
  const ctx = getAudioContext();
  const reversed = ctx.createBuffer(buffer.numberOfChannels, buffer.length, buffer.sampleRate);
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const src = buffer.getChannelData(c);
    const dst = reversed.getChannelData(c);
    for (let i = 0; i < buffer.length; i++) {
      dst[i] = src[buffer.length - 1 - i];
    }
  }
  return reversed;
}

/**
 * Amplifies or normalizes an AudioBuffer
 */
export function applyGainToBuffer(buffer: AudioBuffer, gain: number): AudioBuffer {
  const ctx = getAudioContext();
  const result = ctx.createBuffer(buffer.numberOfChannels, buffer.length, buffer.sampleRate);
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const src = buffer.getChannelData(c);
    const dst = result.getChannelData(c);
    for (let i = 0; i < buffer.length; i++) {
      dst[i] = src[i] * gain;
    }
  }
  return result;
}

/**
 * Joins multiple AudioBuffers sequentially
 */
export function joinAudioBuffers(buffers: AudioBuffer[], crossfadeSec: number = 0.5): AudioBuffer {
  if (buffers.length === 0) throw new Error('No buffers to join');
  if (buffers.length === 1) return buffers[0];

  const ctx = getAudioContext();
  const sampleRate = buffers[0].sampleRate;
  const numChannels = Math.max(...buffers.map((b) => b.numberOfChannels));

  const crossfadeSamples = Math.floor(crossfadeSec * sampleRate);

  // Total length calculation taking crossfade into account
  let totalLength = buffers[0].length;
  for (let i = 1; i < buffers.length; i++) {
    const actualFade = Math.min(crossfadeSamples, buffers[i - 1].length, buffers[i].length);
    totalLength += buffers[i].length - actualFade;
  }

  const result = ctx.createBuffer(numChannels, totalLength, sampleRate);

  for (let c = 0; c < numChannels; c++) {
    const outData = result.getChannelData(c);
    let currentOffset = 0;

    for (let bIdx = 0; bIdx < buffers.length; bIdx++) {
      const buf = buffers[bIdx];
      const srcChannel = c < buf.numberOfChannels ? buf.getChannelData(c) : buf.getChannelData(0);
      const isLast = bIdx === buffers.length - 1;
      const actualFade = isLast ? 0 : Math.min(crossfadeSamples, buf.length, buffers[bIdx + 1].length);

      for (let i = 0; i < buf.length; i++) {
        const outIdx = currentOffset + i;
        if (outIdx >= totalLength) break;

        let sample = srcChannel[i];

        // Apply fade-out if in crossfade region at the end
        if (actualFade > 0 && i >= buf.length - actualFade) {
          const fadeProgress = (buf.length - i) / actualFade;
          sample *= fadeProgress;
        }

        // Apply fade-in if in crossfade region at the beginning of subsequent buffers
        if (bIdx > 0 && i < actualFade) {
          const fadeProgress = i / actualFade;
          sample *= fadeProgress;
          outData[outIdx] += sample;
        } else {
          outData[outIdx] = sample;
        }
      }

      currentOffset += buf.length - actualFade;
    }
  }

  return result;
}

export interface EqualizerBand {
  freq: number;
  gain: number; // in dB (-12 to +12)
  type?: BiquadFilterType;
}

export const EQ_FREQUENCIES = [32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];

export const EQ_PRESETS: Record<string, number[]> = {
  Plano: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  'Bass Boost': [8, 7, 5, 2, 0, 0, 0, 0, 0, 0],
  Vocal: [-2, -2, -1, 2, 5, 5, 3, 1, 0, -2],
  Rock: [5, 4, 2, -1, -2, 0, 2, 4, 5, 6],
  Pop: [-1, 1, 3, 4, 3, 0, -1, 1, 3, 4],
  Electrónica: [6, 5, 2, 0, -2, 2, 1, 3, 5, 6],
  Acústico: [3, 2, 1, 1, 2, 2, 3, 3, 4, 3],
  Jazz: [3, 2, 0, 2, -2, -2, 0, 2, 3, 4],
  Club: [0, 0, 2, 3, 3, 3, 2, 0, 0, 0],
  Clásica: [5, 4, 3, 2, -1, -1, 0, 2, 3, 4],
};

/**
 * Render studio-grade Equalizer faster than real-time via OfflineAudioContext
 */
export async function renderEqualizer(
  buffer: AudioBuffer,
  bands: { freq: number; gain: number }[]
): Promise<AudioBuffer> {
  const offlineCtx = new OfflineAudioContext(
    buffer.numberOfChannels,
    buffer.length,
    buffer.sampleRate
  );

  const source = offlineCtx.createBufferSource();
  source.buffer = buffer;

  let lastNode: AudioNode = source;

  bands.forEach((b, idx) => {
    const filter = offlineCtx.createBiquadFilter();
    if (idx === 0) {
      filter.type = 'lowshelf';
    } else if (idx === bands.length - 1) {
      filter.type = 'highshelf';
    } else {
      filter.type = 'peaking';
      filter.Q.value = 1.4;
    }
    filter.frequency.value = b.freq;
    filter.gain.value = b.gain;

    lastNode.connect(filter);
    lastNode = filter;
  });

  lastNode.connect(offlineCtx.destination);
  source.start(0);

  return await offlineCtx.startRendering();
}

/**
 * Client-side Vocal Remover / Karaoke extractor using phase cancellation
 */
export function processVocalRemover(
  buffer: AudioBuffer,
  mode: 'remove' | 'isolate' = 'remove'
): AudioBuffer {
  const ctx = getAudioContext();
  const numChannels = buffer.numberOfChannels;
  const outBuffer = ctx.createBuffer(2, buffer.length, buffer.sampleRate);

  const outL = outBuffer.getChannelData(0);
  const outR = outBuffer.getChannelData(1);

  if (numChannels === 1) {
    // Mono track - cannot use stereo phase cancellation
    const mono = buffer.getChannelData(0);
    outL.set(mono);
    outR.set(mono);
    return outBuffer;
  }

  const inL = buffer.getChannelData(0);
  const inR = buffer.getChannelData(1);

  if (mode === 'remove') {
    // Vocal Remover (Karaoke / Instrumental): Phase cancellation of center channel
    for (let i = 0; i < buffer.length; i++) {
      const side = (inL[i] - inR[i]) * 0.85;
      outL[i] = side;
      outR[i] = -side;
    }
  } else {
    // Vocal Isolator: Center channel extraction
    for (let i = 0; i < buffer.length; i++) {
      const center = (inL[i] + inR[i]) * 0.65;
      outL[i] = center;
      outR[i] = center;
    }
  }

  return outBuffer;
}
