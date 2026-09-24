import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  formatTime,
  formatFileSize,
  audioBufferToWav,
  processVocalRemover,
} from '@/lib/audio/audio-engine';

describe('Audio Engine Suite', () => {
  describe('formatTime', () => {
    it('should format seconds into MM:SS.ms or HH:MM:SS', () => {
      expect(formatTime(0)).toBe('00:00.0');
      expect(formatTime(45.2)).toBe('00:45.2');
      expect(formatTime(65.5)).toBe('01:05.5');
      expect(formatTime(3600)).toBe('01:00:00');
      expect(formatTime(3665)).toBe('01:01:05');
      expect(formatTime(-5)).toBe('00:00');
      expect(formatTime(NaN)).toBe('00:00');
    });
  });

  describe('formatFileSize', () => {
    it('should format byte sizes correctly into KB, MB, GB', () => {
      expect(formatFileSize(0)).toBe('0 B');
      expect(formatFileSize(1024)).toBe('1.00 KB');
      expect(formatFileSize(1048576)).toBe('1.00 MB');
      expect(formatFileSize(1073741824)).toBe('1.00 GB');
      expect(formatFileSize(52428800)).toBe('50.00 MB');
    });
  });

  describe('audioBufferToWav encoding', () => {
    it('should generate a valid RIFF WAVE 16-bit PCM buffer structure', async () => {
      const sampleRate = 44100;
      const numChannels = 2;
      const durationSec = 0.5;
      const length = Math.floor(sampleRate * durationSec);

      // Create mock AudioBuffer
      const channel1 = new Float32Array(length);
      const channel2 = new Float32Array(length);

      // Generate 440Hz sine wave
      for (let i = 0; i < length; i++) {
        channel1[i] = Math.sin((2 * Math.PI * 440 * i) / sampleRate) * 0.8;
        channel2[i] = Math.sin((2 * Math.PI * 880 * i) / sampleRate) * 0.8;
      }

      const mockBuffer = {
        sampleRate,
        numberOfChannels: numChannels,
        length,
        duration: durationSec,
        getChannelData: (c: number) => (c === 0 ? channel1 : channel2),
      } as unknown as AudioBuffer;

      const wavBlob = audioBufferToWav(mockBuffer, 0, durationSec, 0.05, 0.05);
      expect(wavBlob).toBeDefined();
      expect(wavBlob.type).toBe('audio/wav');

      const arrayBuffer = await wavBlob.arrayBuffer();
      const view = new DataView(arrayBuffer);

      // 1. Check RIFF header
      const riff = String.fromCharCode(
        view.getUint8(0),
        view.getUint8(1),
        view.getUint8(2),
        view.getUint8(3)
      );
      expect(riff).toBe('RIFF');

      // 2. Check WAVE identifier
      const wave = String.fromCharCode(
        view.getUint8(8),
        view.getUint8(9),
        view.getUint8(10),
        view.getUint8(11)
      );
      expect(wave).toBe('WAVE');

      // 3. Check "fmt " subchunk
      const fmt = String.fromCharCode(
        view.getUint8(12),
        view.getUint8(13),
        view.getUint8(14),
        view.getUint8(15)
      );
      expect(fmt).toBe('fmt ');

      // Subchunk size: 16
      expect(view.getUint32(16, true)).toBe(16);
      // AudioFormat: 1 (PCM)
      expect(view.getUint16(20, true)).toBe(1);
      // Channels: 2
      expect(view.getUint16(22, true)).toBe(numChannels);
      // SampleRate: 44100
      expect(view.getUint32(24, true)).toBe(sampleRate);
      // BitsPerSample: 16
      expect(view.getUint16(34, true)).toBe(16);

      // 4. Check "data" subchunk
      const dataStr = String.fromCharCode(
        view.getUint8(36),
        view.getUint8(37),
        view.getUint8(38),
        view.getUint8(39)
      );
      expect(dataStr).toBe('data');

      // Total expected data size: numSamples * channels * 2 bytes
      const expectedDataSize = length * numChannels * 2;
      expect(view.getUint32(40, true)).toBe(expectedDataSize);
      expect(arrayBuffer.byteLength).toBe(44 + expectedDataSize);
    });
  });

  describe('processVocalRemover', () => {
    it('should perform phase cancellation for vocal removal and center channel isolation', () => {
      const length = 1000;
      const sampleRate = 44100;
      const chL = new Float32Array(length);
      const chR = new Float32Array(length);

      // Center vocal signal present on both channels identically
      // Plus distinct stereo instruments
      for (let i = 0; i < length; i++) {
        const vocal = 0.5;
        const instrumentL = 0.3;
        const instrumentR = -0.3;
        chL[i] = vocal + instrumentL;
        chR[i] = vocal + instrumentR;
      }

      // Mock audio context createBuffer
      const mockOutL = new Float32Array(length);
      const mockOutR = new Float32Array(length);
      const mockOutBuffer = {
        numberOfChannels: 2,
        length,
        sampleRate,
        getChannelData: (c: number) => (c === 0 ? mockOutL : mockOutR),
      } as AudioBuffer;

      class MockAudioContext {
        state = 'running';
        resume = vi.fn();
        createBuffer() {
          return mockOutBuffer;
        }
      }
      (global as any).window = {
        AudioContext: MockAudioContext,
      };

      const mockBuffer = {
        numberOfChannels: 2,
        length,
        sampleRate,
        getChannelData: (c: number) => (c === 0 ? chL : chR),
      } as unknown as AudioBuffer;

      // 1. Test Karaoke (remove vocals)
      const removed = processVocalRemover(mockBuffer, 'remove');
      expect(removed).toBeDefined();
      const outL = removed.getChannelData(0);
      // Since vocal is equal in L and R, (chL - chR) cancels out the vocal:
      // (vocal + 0.3) - (vocal - 0.3) = 0.6 -> side signal remains!
      expect(outL[0]).toBeCloseTo(0.6 * 0.85, 2);

      // 2. Test Vocal Isolation
      const isolated = processVocalRemover(mockBuffer, 'isolate');
      expect(isolated).toBeDefined();
      const isoL = isolated.getChannelData(0);
      // (chL + chR) * 0.65 = (0.8 + 0.2) * 0.65 = 1.0 * 0.65 = 0.65
      expect(isoL[0]).toBeCloseTo(0.65, 2);
    });
  });
});
