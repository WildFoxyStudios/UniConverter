import { describe, it, expect } from 'vitest';
import {
  convertData,
  jsonToCsv,
  csvToJson,
} from '@/lib/utilities/data-conversion-engine';
import {
  rgbToHex,
  rgbToHsl,
  getContrastTextColor,
  exportPaletteToCss,
  exportPaletteToJson,
} from '@/lib/image/color-engine';
import { frequencyToNote, autoCorrelate } from '@/lib/audio/audio-tuner-engine';
import { PDFDocument } from 'pdf-lib';
import { signPdfWithText } from '@/lib/pdf/pdf-sign-engine';
import {
  parseSrt,
  parseVtt,
  generateSrt,
  generateVtt,
  formatTimestamp,
  parseTimestamp,
  getActiveCue,
} from '@/lib/video/subtitles-engine';
import { VISUALIZER_THEME_PALETTES } from '@/lib/audio/audio-visualizer-engine';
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
} from '@/lib/utilities/encoder-engine';

describe('Mega-Suite New Engines & Processing Logic', () => {
  describe('Data Conversion Engine (JSON, CSV, YAML)', () => {
    const sampleArray = [
      { name: 'UniConverter', category: 'Media', year: 2026 },
      { name: 'CropTool', category: 'Image', year: 2026 },
    ];

    it('converts JSON to CSV correctly', () => {
      const csv = jsonToCsv(sampleArray);
      expect(csv).toContain('name,category,year');
      expect(csv).toContain('UniConverter,Media,2026');
      expect(csv).toContain('CropTool,Image,2026');
    });

    it('converts CSV back to JSON correctly', () => {
      const csv = 'name,category,year\nUniConverter,Media,2026\nCropTool,Image,2026';
      const parsed = csvToJson(csv) as Record<string, unknown>[];
      expect(parsed).toHaveLength(2);
      expect(parsed[0].name).toBe('UniConverter');
      expect(parsed[0].year).toBe(2026);
    });

    it('bidirectionally converts JSON to YAML and back', () => {
      const jsonStr = JSON.stringify({ project: 'UniConverter', tools: 62 });
      const yamlStr = convertData(jsonStr, 'json', 'yaml');
      expect(yamlStr).toContain('project: UniConverter');
      expect(yamlStr).toContain('tools: 62');

      const backToJson = convertData(yamlStr, 'yaml', 'json');
      const parsed = JSON.parse(backToJson);
      expect(parsed.project).toBe('UniConverter');
      expect(parsed.tools).toBe(62);
    });
  });

  describe('Color Palette & Harmony Engine', () => {
    it('converts RGB to HEX correctly', () => {
      expect(rgbToHex(255, 255, 255)).toBe('#FFFFFF');
      expect(rgbToHex(0, 0, 0)).toBe('#000000');
      expect(rgbToHex(79, 70, 229)).toBe('#4F46E5');
    });

    it('calculates HSL and contrast text correctly', () => {
      const hsl = rgbToHsl(255, 0, 0); // Pure red
      expect(hsl.h).toBe(0);
      expect(hsl.s).toBe(100);
      expect(hsl.l).toBe(50);

      // Contrast: White text on dark, black text on bright
      expect(getContrastTextColor(0, 0, 0)).toBe('#FFFFFF');
      expect(getContrastTextColor(255, 255, 255)).toBe('#000000');
    });

    it('exports palette to valid CSS variables', () => {
      const dummyPalette = [
        {
          hex: '#4F46E5',
          rgb: { r: 79, g: 70, b: 229 },
          hsl: { h: 243, s: 75, l: 59 },
          percentage: 60,
          textColor: '#FFFFFF',
        },
      ];
      const css = exportPaletteToCss(dummyPalette);
      expect(css).toContain('--color-1: #4F46E5;');
    });
  });

  describe('Audio Tuner & Pitch Engine', () => {
    it('accurately identifies note name and octave from Hz', () => {
      // 440 Hz is Concert A4
      const a4 = frequencyToNote(440);
      expect(a4.note).toBe('A');
      expect(a4.octave).toBe(4);
      expect(a4.inTune).toBe(true);
      expect(Math.abs(a4.cents)).toBeLessThanOrEqual(2);

      // 261.63 Hz is Middle C (C4)
      const c4 = frequencyToNote(261.63);
      expect(c4.note).toBe('C');
      expect(c4.octave).toBe(4);
      expect(c4.inTune).toBe(true);
    });

    it('handles silence in auto-correlation without crashing', () => {
      const silence = new Float32Array(1024).fill(0);
      const res = autoCorrelate(silence, 44100);
      expect(res.freq).toBe(-1);
    });
  });

  describe('PDF Signature Stamping Engine', () => {
    it('embeds typed text signature onto PDF page', async () => {
      const pdfDoc = await PDFDocument.create();
      pdfDoc.addPage([595, 842]);
      const initialBytes = await pdfDoc.save();

      const signedBytes = await signPdfWithText(
        initialBytes.buffer as ArrayBuffer,
        'Sandy Echevarria',
        { pageNumber: 1, x: 100, y: 100, width: 200, height: 50 }
      );

      expect(signedBytes).toBeInstanceOf(Uint8Array);
      expect(signedBytes.byteLength).toBeGreaterThan(initialBytes.byteLength);

      // Load signed doc to verify structure
      const signedDoc = await PDFDocument.load(signedBytes);
      expect(signedDoc.getPageCount()).toBe(1);
    });
  });

  describe('Video Subtitles Engine (SRT & VTT)', () => {
    const sampleSrt = `1\n00:00:01,000 --> 00:00:04,500\nHello from UniConverter!\n\n2\n00:00:05,000 --> 00:00:08,250\nPrivate and client-side subtitles.`;

    it('parses SRT into structured cues', () => {
      const cues = parseSrt(sampleSrt);
      expect(cues).toHaveLength(2);
      expect(cues[0].startTime).toBe(1.0);
      expect(cues[0].endTime).toBe(4.5);
      expect(cues[0].text).toBe('Hello from UniConverter!');
      expect(cues[1].startTime).toBe(5.0);
      expect(cues[1].endTime).toBe(8.25);
    });

    it('generates valid SRT format from cues', () => {
      const cues = [
        { id: '1', startTime: 0, endTime: 3.2, text: 'Test subtitle line' },
      ];
      const srt = generateSrt(cues);
      expect(srt).toContain('1\n00:00:00,000 --> 00:00:03,200\nTest subtitle line');
    });

    it('generates valid WebVTT format from cues', () => {
      const cues = [
        { id: '1', startTime: 2.5, endTime: 5.0, text: 'WebVTT caption' },
      ];
      const vtt = generateVtt(cues);
      expect(vtt).toContain('WEBVTT');
      expect(vtt).toContain('00:00:02.500 --> 00:00:05.000');
    });

    it('accurately identifies active cue at specific timestamp', () => {
      const cues = [
        { id: '1', startTime: 2.0, endTime: 5.0, text: 'First' },
        { id: '2', startTime: 6.0, endTime: 9.0, text: 'Second' },
      ];
      expect(getActiveCue(cues, 1.5)).toBeUndefined();
      expect(getActiveCue(cues, 3.5)?.text).toBe('First');
      expect(getActiveCue(cues, 5.5)).toBeUndefined();
      expect(getActiveCue(cues, 7.2)?.text).toBe('Second');
    });

    it('formats and parses timestamps reciprocally', () => {
      const seconds = 3661.45; // 1 hr, 1 min, 1 sec, 450 ms
      const srtTime = formatTimestamp(seconds, 'srt');
      expect(srtTime).toBe('01:01:01,450');
      const parsed = parseTimestamp(srtTime);
      expect(parsed).toBeCloseTo(seconds, 2);
    });
  });

  describe('Audio Waveform Visualizer Engine', () => {
    it('provides palettes with primary, secondary, and glow configurations', () => {
      const themes = ['neon-teal', 'sunset', 'cyberpunk', 'monochrome'] as const;
      themes.forEach((t) => {
        expect(VISUALIZER_THEME_PALETTES[t]).toBeDefined();
        expect(VISUALIZER_THEME_PALETTES[t].primary).toMatch(/^#[0-9a-fA-F]{6}$/);
        expect(VISUALIZER_THEME_PALETTES[t].secondary).toMatch(/^#[0-9a-fA-F]{6}$/);
        expect(VISUALIZER_THEME_PALETTES[t].glow).toBeTruthy();
      });
    });
  });

  describe('Favicon & App Icon Pack Engine', () => {
    it('defines standard web, Apple, and Android icon resolutions', () => {
      const sizes = FAVICON_SIZES.map((s) => s.size);
      expect(sizes).toContain(16);
      expect(sizes).toContain(32);
      expect(sizes).toContain(48);
      expect(sizes).toContain(180);
      expect(sizes).toContain(192);
      expect(sizes).toContain(512);
    });

    it('generates compliant site.webmanifest JSON', () => {
      const manifestStr = generateManifestJson('My Test App', '#14b8a6');
      const manifest = JSON.parse(manifestStr);
      expect(manifest.name).toBe('My Test App');
      expect(manifest.theme_color).toBe('#14b8a6');
      expect(manifest.icons).toHaveLength(2);
      expect(manifest.icons[0].sizes).toBe('192x192');
      expect(manifest.icons[1].sizes).toBe('512x512');
    });

    it('generates HTML head snippet with proper link tags', () => {
      const snippet = generateHtmlSnippet('#14b8a6');
      expect(snippet).toContain('<link rel="icon" type="image/x-icon" href="/favicon.ico">');
      expect(snippet).toContain('<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">');
      expect(snippet).toContain('<link rel="manifest" href="/site.webmanifest">');
      expect(snippet).toContain('<meta name="theme-color" content="#14b8a6">');
    });
  });

  describe('PDF Redaction Engine', () => {
    it('irreversibly stamps redaction rectangles onto PDF bytes', async () => {
      const doc = await PDFDocument.create();
      doc.addPage([600, 800]);
      const initialBytes = await doc.save();

      const redactions: RedactionBox[] = [
        {
          id: 'red-1',
          pageNumber: 1,
          xPct: 10,
          yPct: 20,
          widthPct: 40,
          heightPct: 10,
          style: 'black',
        },
        {
          id: 'red-2',
          pageNumber: 1,
          xPct: 10,
          yPct: 40,
          widthPct: 50,
          heightPct: 10,
          style: 'stamp',
          stampText: '[CONFIDENTIAL]',
        },
      ];

      const redactedBytes = await applyRedactionsToPdf(initialBytes.buffer as ArrayBuffer, redactions);
      expect(redactedBytes).toBeInstanceOf(Uint8Array);
      expect(redactedBytes.byteLength).toBeGreaterThan(initialBytes.byteLength);

      const reloaded = await PDFDocument.load(redactedBytes);
      expect(reloaded.getPageCount()).toBe(1);
    });
  });

  describe('Developer Universal Encoder & Decoder Engine', () => {
    const testString = 'UniConverter 2026! 🚀 <script>alert("test")</script>';

    it('encodes and decodes Base64 (Standard & URL-safe) with utf-8 support', () => {
      const b64 = encodeBase64(testString, false);
      expect(decodeBase64(b64, false)).toBe(testString);

      const b64url = encodeBase64(testString, true);
      expect(b64url).not.toContain('+');
      expect(b64url).not.toContain('/');
      expect(decodeBase64(b64url, true)).toBe(testString);
    });

    it('encodes and decodes Hexadecimal bytes correctly', () => {
      const hex = encodeHex('Hello');
      expect(hex).toBe('48 65 6c 6c 6f');
      expect(decodeHex(hex)).toBe('Hello');
    });

    it('encodes and decodes 8-bit Binary representation', () => {
      const bin = encodeBinary('AB');
      expect(bin).toBe('01000001 01000010');
      expect(decodeBinary(bin)).toBe('AB');
    });

    it('encodes HTML special entities', () => {
      const raw = '<b>"Salt & Pepper" < ></b>';
      const encoded = encodeHtml(raw);
      expect(encoded).toBe('&lt;b&gt;&quot;Salt &amp; Pepper&quot; &lt; &gt;&lt;/b&gt;');
    });

    it('rot13 encrypts and decrypts (symmetric cipher)', () => {
      const message = 'Hello World';
      const rotated = rot13(message);
      expect(rotated).not.toBe(message);
      expect(rot13(rotated)).toBe(message);
    });

    it('decodes JWT tokens and inspects payload expiration', () => {
      const fakeToken =
        'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IlNhbmR5IEVjaGV2YXJyaWEiLCJyb2xlIjoiYWRtaW4iLCJpYXQiOjE1MTYyMzkwMjIsImV4cCI6MjUwMDAwMDAwMH0.signature123';
      const decoded = decodeJwt(fakeToken);
      expect(decoded.header.alg).toBe('HS256');
      expect(decoded.payload.name).toBe('Sandy Echevarria');
      expect(decoded.payload.role).toBe('admin');
      expect(decoded.isExpired).toBe(false);
      expect(decoded.signature).toBe('signature123');
    });

    it('processes encode and decode dispatcher smoothly', () => {
      expect(processEncode('test', 'url')).toBe('test');
      expect(processEncode('hello world', 'url')).toBe('hello%20world');
      expect(processDecode('hello%20world', 'url')).toBe('hello world');
    });
  });
});
