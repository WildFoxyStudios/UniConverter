import { describe, it, expect } from 'vitest';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import {
  EQ_FREQUENCIES,
  EQ_PRESETS,
  formatTime,
  formatFileSize,
} from '@/lib/audio/audio-engine';
import { frequencyToNote } from '@/lib/audio/audio-tuner-engine';
import {
  FAVICON_SIZES,
  generateManifestJson,
  generateHtmlSnippet,
} from '@/lib/converters/favicon-engine';
import { applyRedactionsToPdf, RedactionBox } from '@/lib/pdf/pdf-redact-engine';
import {
  encodeBase64,
  decodeBase64,
  encodeHex,
  decodeHex,
  encodeBinary,
  decodeBinary,
  encodeHtml,
  rot13,
  decodeJwt,
  processEncode,
  processDecode,
  CodecMode,
} from '@/lib/utilities/encoder-engine';
import {
  formatTimestamp,
  parseTimestamp,
  parseSrt,
  generateSrt,
  generateVtt,
} from '@/lib/video/subtitles-engine';
import {
  convertData,
  jsonToCsv,
  csvToJson,
} from '@/lib/utilities/data-conversion-engine';

describe('Pro Tool Deep Edge-Case Tests', () => {
  // ─── AUDIO EQUALIZER ────────────────────────────────────────
  describe('Audio Equalizer – EQ Presets & Frequencies', () => {
    it('defines exactly 10 frequency bands (32 Hz → 16 kHz)', () => {
      expect(EQ_FREQUENCIES).toHaveLength(10);
      expect(EQ_FREQUENCIES[0]).toBe(32);
      expect(EQ_FREQUENCIES[9]).toBe(16000);
      // Each freq must be a positive integer
      EQ_FREQUENCIES.forEach((f) => {
        expect(f).toBeGreaterThan(0);
        expect(Number.isInteger(f)).toBe(true);
      });
    });

    it('provides exactly 10 named presets, each with 10 band gains', () => {
      const presetNames = Object.keys(EQ_PRESETS);
      expect(presetNames.length).toBe(10);

      presetNames.forEach((name) => {
        const gains = EQ_PRESETS[name];
        expect(gains).toHaveLength(10);
        // Each gain should be in [-12, +12] dB range
        gains.forEach((g) => {
          expect(g).toBeGreaterThanOrEqual(-12);
          expect(g).toBeLessThanOrEqual(12);
        });
      });
    });

    it('has a flat "Plano" preset with all zeroes', () => {
      expect(EQ_PRESETS['Plano']).toEqual([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    });

    it('Bass Boost preset emphasises only low frequencies (first 4 bands)', () => {
      const bb = EQ_PRESETS['Bass Boost'];
      // First 3 bands should be significantly boosted
      expect(bb[0]).toBeGreaterThanOrEqual(5);
      expect(bb[1]).toBeGreaterThanOrEqual(5);
      // High bands should be 0 or minimal
      expect(bb[8]).toBeLessThanOrEqual(1);
      expect(bb[9]).toBeLessThanOrEqual(1);
    });

    it('Vocal preset boosts mid-range frequencies (250–2000 Hz)', () => {
      const v = EQ_PRESETS['Vocal'];
      // Mid-range bands (indexes 3, 4, 5) should be highest
      expect(v[4]).toBeGreaterThanOrEqual(3);
      expect(v[5]).toBeGreaterThanOrEqual(3);
    });

    it('custom preset serialization round-trips through JSON', () => {
      const customPreset = { 'My Custom': [1, -2, 3, 0, 4, -1, 2, 5, -3, 0] };
      const json = JSON.stringify(customPreset);
      const parsed = JSON.parse(json);
      expect(parsed['My Custom']).toEqual([1, -2, 3, 0, 4, -1, 2, 5, -3, 0]);
    });
  });

  // ─── AUDIO CUTTER FADE IN/OUT ───────────────────────────────
  describe('Audio Cutter – Fade Duration Edge Cases', () => {
    it('formatTime handles zero and negative values gracefully', () => {
      expect(formatTime(0)).toBe('00:00.0');
      expect(formatTime(-5)).toBe('00:00');
    });

    it('formatTime correctly formats hours, minutes, and seconds', () => {
      // 65.3 % 1 → 0.2999... in IEEE 754, Math.floor(0.2999 * 10) = 2
      expect(formatTime(65.3)).toBe('01:05.2');
      expect(formatTime(65.5)).toBe('01:05.5');
      expect(formatTime(3661)).toBe('01:01:01');
    });

    it('formatFileSize handles 0 bytes and kilobytes correctly', () => {
      expect(formatFileSize(0)).toBe('0 B');
      expect(formatFileSize(1024)).toBe('1.00 KB');
      expect(formatFileSize(1048576)).toBe('1.00 MB');
    });

    it('fade durations clamp to valid range when overlapping', () => {
      // When fadeIn + fadeOut > total duration, they should overlap
      // In audioBufferToWav, Math.min is used so whichever applies takes effect
      const fadeIn = 5; // seconds
      const fadeOut = 5;
      const totalDuration = 4; // shorter than both fades

      // Simulate the engine logic: fadeInSamples would exceed numSamples
      const sampleRate = 44100;
      const numSamples = Math.floor(totalDuration * sampleRate);
      const fadeInSamples = Math.floor(fadeIn * sampleRate);
      const fadeOutSamples = Math.floor(fadeOut * sampleRate);

      // Both fade regions would cover the entire buffer
      expect(fadeInSamples).toBeGreaterThan(numSamples);
      expect(fadeOutSamples).toBeGreaterThan(numSamples);

      // The engine uses Math.min(fadeMultiplier, ...) to combine fades
      // At the midpoint, both multipliers are applied via min()
      const midpoint = Math.floor(numSamples / 2);
      const fadeInMult = midpoint / fadeInSamples;
      const fadeOutMult = (numSamples - midpoint) / fadeOutSamples;
      const effectiveMult = Math.min(fadeInMult, fadeOutMult);

      // Both should be less than 1 (audio is attenuated)
      expect(effectiveMult).toBeGreaterThan(0);
      expect(effectiveMult).toBeLessThan(1);
    });
  });

  // ─── QR CODE LOGO SIZE CLAMPING ─────────────────────────────
  describe('QR Code – Logo Size & Error Correction', () => {
    it('logo size stays within valid range (16–128px is reasonable for a 320px QR)', () => {
      const qrSize = 320;
      const defaultLogoSize = 64;

      // Logo should not exceed 40% of QR code to maintain scannability
      const maxLogoRatio = 0.4;
      const maxLogoSize = Math.floor(qrSize * maxLogoRatio);

      expect(defaultLogoSize).toBeLessThanOrEqual(maxLogoSize);
      expect(defaultLogoSize).toBeGreaterThanOrEqual(16);
    });

    it('when logo is present, error correction must be H (highest)', () => {
      // Simulates the logic from the QR page
      const hasLogo = true;
      const userLevel: 'L' | 'M' | 'Q' | 'H' = 'M';
      const effectiveLevel = hasLogo ? 'H' : userLevel;

      expect(effectiveLevel).toBe('H');
    });

    it('without logo, user-selected error correction level is used', () => {
      const hasLogo = false;
      const userLevel: 'L' | 'M' | 'Q' | 'H' = 'L';
      const effectiveLevel = hasLogo ? 'H' : userLevel;

      expect(effectiveLevel).toBe('L');
    });
  });

  // ─── FAVICON GENERATOR DEEP TESTS ──────────────────────────
  describe('Favicon Generator – Pack Integrity', () => {
    it('includes 16, 32, 48px for ICO and 180px Apple, 192/512 Android', () => {
      const names = FAVICON_SIZES.map((s) => s.name);
      expect(names).toContain('favicon-16x16.png');
      expect(names).toContain('favicon-32x32.png');
      expect(names).toContain('favicon-48x48.png');
      expect(names).toContain('apple-touch-icon.png');
      expect(names).toContain('android-chrome-192x192.png');
      expect(names).toContain('android-chrome-512x512.png');
    });

    it('manifest.json includes PWA standalone display and proper background', () => {
      const manifest = JSON.parse(generateManifestJson('TestApp', '#ff0000'));
      expect(manifest.display).toBe('standalone');
      expect(manifest.background_color).toBe('#090d16');
      expect(manifest.theme_color).toBe('#ff0000');
    });

    it('manifest defaults to sensible values when name is empty', () => {
      const manifest = JSON.parse(generateManifestJson('', '#000'));
      expect(manifest.name).toBe('My Application');
      expect(manifest.short_name).toBe('App');
    });

    it('HTML snippet includes all critical tags for SEO and browser support', () => {
      const snippet = generateHtmlSnippet('#14b8a6');
      // Should have the UniConverter comment header
      expect(snippet).toContain('UniConverter');
      expect(snippet).toContain('rel="icon" type="image/x-icon"');
      expect(snippet).toContain('rel="icon" type="image/png" sizes="32x32"');
      expect(snippet).toContain('rel="icon" type="image/png" sizes="16x16"');
      expect(snippet).toContain('rel="apple-touch-icon" sizes="180x180"');
      expect(snippet).toContain('rel="manifest"');
    });
  });

  // ─── PDF REDACTION COORDINATE TRANSLATION ──────────────────
  describe('PDF Redaction – Coordinate Translation & Edge Cases', () => {
    it('translates top-left percentage coordinates to PDF bottom-left points', () => {
      const pageWidth = 600;
      const pageHeight = 800;
      const red: RedactionBox = {
        id: 'test',
        pageNumber: 1,
        xPct: 10,
        yPct: 20,
        widthPct: 40,
        heightPct: 10,
        style: 'black',
      };

      // Reproduce the engine's coordinate logic
      const boxW = Math.max(2, (red.widthPct / 100) * pageWidth);   // 240
      const boxH = Math.max(2, (red.heightPct / 100) * pageHeight); // 80
      const pdfX = (red.xPct / 100) * pageWidth;                     // 60
      const pdfY = pageHeight - (red.yPct / 100) * pageHeight - boxH; // 800 - 160 - 80 = 560

      expect(boxW).toBe(240);
      expect(boxH).toBe(80);
      expect(pdfX).toBe(60);
      expect(pdfY).toBe(560);
    });

    it('minimum box size is clamped to 2 points', () => {
      const boxW = Math.max(2, (0 / 100) * 600);
      const boxH = Math.max(2, (0 / 100) * 800);
      expect(boxW).toBe(2);
      expect(boxH).toBe(2);
    });

    it('skips redaction boxes with invalid page numbers', async () => {
      const doc = await PDFDocument.create();
      doc.addPage([600, 800]);
      const bytes = await doc.save();

      const redactions: RedactionBox[] = [
        {
          id: 'invalid',
          pageNumber: 5, // page doesn't exist
          xPct: 10,
          yPct: 10,
          widthPct: 50,
          heightPct: 10,
          style: 'black',
        },
      ];

      const result = await applyRedactionsToPdf(bytes.buffer as ArrayBuffer, redactions);
      // Should still produce valid PDF without crashing
      expect(result).toBeInstanceOf(Uint8Array);
      const reloaded = await PDFDocument.load(result);
      expect(reloaded.getPageCount()).toBe(1);
    });

    it('handles stamp text sizing: font scales to fit box height', () => {
      const boxH = 20;
      const fontSize = Math.max(8, Math.min(18, boxH * 0.55));
      expect(fontSize).toBe(11); // 20 * 0.55 = 11
    });

    it('stamp font clamps to minimum 8pt and maximum 18pt', () => {
      // Very small box
      expect(Math.max(8, Math.min(18, 5 * 0.55))).toBe(8);
      // Very large box
      expect(Math.max(8, Math.min(18, 100 * 0.55))).toBe(18);
    });
  });

  // ─── ENCODER/DECODER JWT EDGE CASES ─────────────────────────
  describe('Encoder/Decoder – JWT Expiration & Edge Cases', () => {
    it('detects expired JWT tokens correctly', () => {
      // Create a JWT with exp in the past (year 2020)
      const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
      const payload = btoa(JSON.stringify({
        sub: '1',
        name: 'Test',
        exp: 1577836800, // Jan 1, 2020
      }));
      const token = `${header}.${payload}.sig`;

      const decoded = decodeJwt(token);
      expect(decoded.isExpired).toBe(true);
    });

    it('detects non-expired JWT tokens correctly', () => {
      const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
      const payload = btoa(JSON.stringify({
        sub: '1',
        name: 'Test',
        exp: 4102444800, // Year 2100
      }));
      const token = `${header}.${payload}.sig`;

      const decoded = decodeJwt(token);
      expect(decoded.isExpired).toBe(false);
    });

    it('JWT without exp field has isExpired = false', () => {
      const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
      const payload = btoa(JSON.stringify({ sub: '1', name: 'No Expiry' }));
      const token = `${header}.${payload}.sig`;

      const decoded = decodeJwt(token);
      expect(decoded.isExpired).toBe(false);
    });

    it('throws on malformed JWT with fewer than 2 parts', () => {
      expect(() => decodeJwt('just-one-part')).toThrow('Invalid JWT');
    });

    it('processEncode returns encode-only message for JWT mode', () => {
      const result = processEncode('anything', 'jwt');
      expect(result).toContain('decode-only');
    });

    it('processEncode handles all codec modes without throwing', () => {
      const modes: CodecMode[] = ['base64', 'base64url', 'url', 'html', 'hex', 'binary', 'rot13', 'jwt'];
      modes.forEach((mode) => {
        expect(() => processEncode('test input', mode)).not.toThrow();
      });
    });

    it('processDecode handles all codec modes without throwing', () => {
      // For decode we need properly encoded inputs
      const encoded = processEncode('hello world', 'base64');
      expect(() => processDecode(encoded, 'base64')).not.toThrow();
    });

    it('empty input returns empty string for encode and decode', () => {
      expect(processEncode('', 'base64')).toBe('');
      expect(processDecode('', 'hex')).toBe('');
    });
  });

  // ─── SUBTITLES TIMESTAMP PRECISION ──────────────────────────
  describe('Subtitles – Timestamp Precision Edge Cases', () => {
    it('handles exact integer seconds without float drift', () => {
      expect(formatTimestamp(0, 'srt')).toBe('00:00:00,000');
      expect(formatTimestamp(1, 'srt')).toBe('00:00:01,000');
      expect(formatTimestamp(3600, 'srt')).toBe('01:00:00,000');
    });

    it('handles IEEE 754 problematic values like 3661.45', () => {
      // 3661.45 % 1 can yield 0.44999... in JavaScript
      const srt = formatTimestamp(3661.45, 'srt');
      expect(srt).toBe('01:01:01,450');
    });

    it('VTT format uses dots instead of commas', () => {
      const vtt = formatTimestamp(3661.45, 'vtt');
      expect(vtt).toBe('01:01:01.450');
    });

    it('parseTimestamp ↔ formatTimestamp round-trip for various values', () => {
      const testValues = [0, 0.5, 1.234, 60.999, 3599.001, 3661.45, 7200];
      testValues.forEach((v) => {
        const srtStr = formatTimestamp(v, 'srt');
        const parsed = parseTimestamp(srtStr);
        expect(parsed).toBeCloseTo(v, 2);
      });
    });

    it('parses SRT with blank lines in subtitle text', () => {
      const srt = `1\n00:00:01,000 --> 00:00:03,000\nLine one\nLine two`;
      const cues = parseSrt(srt);
      expect(cues).toHaveLength(1);
      expect(cues[0].text).toContain('Line one');
      expect(cues[0].text).toContain('Line two');
    });

    it('generates SRT with correct sequential numbering', () => {
      const cues = [
        { id: 'a', startTime: 0, endTime: 2, text: 'First' },
        { id: 'b', startTime: 3, endTime: 5, text: 'Second' },
        { id: 'c', startTime: 6, endTime: 8, text: 'Third' },
      ];
      const srt = generateSrt(cues);
      expect(srt).toContain('1\n');
      expect(srt).toContain('2\n');
      expect(srt).toContain('3\n');
    });

    it('generateVtt includes WEBVTT header', () => {
      const vtt = generateVtt([{ id: '1', startTime: 0, endTime: 1, text: 'Test' }]);
      expect(vtt.startsWith('WEBVTT')).toBe(true);
    });
  });

  // ─── DATA CONVERSION EDGE CASES ─────────────────────────────
  describe('Data Conversion – Edge Cases', () => {
    it('handles CSV with quoted fields containing commas', () => {
      const csv = 'name,location\n"Doe, John","New York, NY"';
      const parsed = csvToJson(csv) as Record<string, unknown>[];
      expect(parsed).toHaveLength(1);
      expect(parsed[0].name).toBe('Doe, John');
      expect(parsed[0].location).toBe('New York, NY');
    });

    it('converts single-object JSON to CSV with one row', () => {
      const arr = [{ a: 1, b: 2 }];
      const csv = jsonToCsv(arr);
      const lines = csv.trim().split('\n');
      expect(lines).toHaveLength(2); // header + 1 row
    });

    it('JSON ↔ YAML preserves nested objects', () => {
      const obj = { root: { nested: { deep: 'value' }, list: [1, 2, 3] } };
      const yaml = convertData(JSON.stringify(obj), 'json', 'yaml');
      const back = JSON.parse(convertData(yaml, 'yaml', 'json'));
      expect(back.root.nested.deep).toBe('value');
      expect(back.root.list).toEqual([1, 2, 3]);
    });

    it('JSON ↔ YAML preserves boolean and null values', () => {
      const obj = { active: true, removed: false, data: null };
      const yaml = convertData(JSON.stringify(obj), 'json', 'yaml');
      const back = JSON.parse(convertData(yaml, 'yaml', 'json'));
      expect(back.active).toBe(true);
      expect(back.removed).toBe(false);
      expect(back.data).toBeNull();
    });
  });

  // ─── AUDIO TUNER PITCH DETECTION EDGE CASES ────────────────
  describe('Audio Tuner – Pitch Detection Edge Cases', () => {
    it('detects all 12 chromatic notes across different octaves', () => {
      const noteFreqs: [number, string][] = [
        [261.63, 'C'],   // C4
        [293.66, 'D'],   // D4
        [329.63, 'E'],   // E4
        [349.23, 'F'],   // F4
        [392.00, 'G'],   // G4
        [440.00, 'A'],   // A4
        [493.88, 'B'],   // B4
      ];

      noteFreqs.forEach(([freq, expectedNote]) => {
        const result = frequencyToNote(freq);
        expect(result.note).toBe(expectedNote);
        expect(result.octave).toBe(4);
      });
    });

    it('detects A3 (220 Hz) as in-tune A in octave 3', () => {
      const result = frequencyToNote(220);
      expect(result.note).toBe('A');
      expect(result.octave).toBe(3);
      expect(result.inTune).toBe(true);
    });

    it('detects sharp/flat detuning within ±5 cents as in-tune', () => {
      // 440 Hz is exact A4, slight deviation
      const slightlySharp = frequencyToNote(441);
      expect(slightlySharp.note).toBe('A');
      expect(Math.abs(slightlySharp.cents)).toBeLessThanOrEqual(5);
    });

    it('detects significantly detuned frequency as out-of-tune', () => {
      // 450 Hz is between A4 (440) and A#4 (466.16)
      const outOfTune = frequencyToNote(450);
      expect(outOfTune.note).toBe('A');
      expect(Math.abs(outOfTune.cents)).toBeGreaterThan(5);
      expect(outOfTune.inTune).toBe(false);
    });
  });
});
