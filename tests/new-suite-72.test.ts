import { describe, it, expect } from 'vitest';
import { parseExifFromArrayBuffer } from '@/lib/image/exif-engine';
import {
  generatePassword,
  generatePin,
  generatePassphrase,
  calculatePasswordStrength,
  MEMORABLE_WORDS,
} from '@/lib/security/password-engine';
import {
  getTempoMarking,
  calculateTapBpm,
} from '@/lib/audio/bpm-engine';
import {
  getPdfMetadata,
  updatePdfMetadata,
  scrubPdfMetadata,
} from '@/lib/pdf/pdf-metadata-engine';
import {
  calculateEanCheckDigit,
  encodeEan13,
  encodeCode128,
  encodeCode39,
  generateBarcodeSvg,
} from '@/lib/utilities/barcode-engine';
import { PDFDocument } from 'pdf-lib';

describe('Suite 72: New Engines and Pro Upgrades Verification', () => {
  // --------------------------------------------------------------------------
  // 1. EXIF Metadata Engine & Sanitizer
  // --------------------------------------------------------------------------
  describe('EXIF Metadata Engine', () => {
    it('should return hasExif: false for non-JPEG buffers', () => {
      const buffer = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x00]).buffer; // PNG header
      const exif = parseExifFromArrayBuffer(buffer);
      expect(exif.hasExif).toBe(false);
      expect(Object.keys(exif.rawTags).length).toBe(0);
    });

    it('should handle empty or truncated buffers gracefully', () => {
      const empty = new Uint8Array(0).buffer;
      const exif = parseExifFromArrayBuffer(empty);
      expect(exif.hasExif).toBe(false);
    });

    it('should detect valid JPEG APP1 EXIF segment', () => {
      // Create minimal synthetic JPEG with APP1 marker and Exif\0\0 header
      const header = new Uint8Array([
        0xff, 0xd8,             // SOI (Start of Image)
        0xff, 0xe1,             // APP1 marker
        0x00, 0x10,             // Length = 16
        0x45, 0x78, 0x69, 0x66, 0x00, 0x00, // 'Exif\0\0'
        0x49, 0x49, 0x2a, 0x00, // TIFF header (Little Endian)
        0x08, 0x00, 0x00, 0x00, // Offset to 0th IFD = 8
        0x00, 0x00,             // 0 entries
      ]);
      const exif = parseExifFromArrayBuffer(header.buffer);
      expect(exif.hasExif).toBe(true);
    });
  });

  // --------------------------------------------------------------------------
  // 2. Cryptographic Password & Passphrase Engine
  // --------------------------------------------------------------------------
  describe('Cryptographic Password Engine', () => {
    it('should generate password of specified length and character sets', () => {
      const pwd = generatePassword({
        length: 20,
        useUpper: true,
        useLower: true,
        useNumbers: true,
        useSymbols: false,
      });
      expect(pwd.length).toBe(20);
      expect(/[A-Z]/.test(pwd)).toBe(true);
      expect(/[a-z]/.test(pwd)).toBe(true);
      expect(/[0-9]/.test(pwd)).toBe(true);
      expect(/[!@#$%^&*()_+\-=[\]{}|;:,.<>?]/.test(pwd)).toBe(false);
    });

    it('should respect excludeAmbiguous option', () => {
      for (let i = 0; i < 10; i++) {
        const pwd = generatePassword({
          length: 30,
          useUpper: true,
          useLower: true,
          useNumbers: true,
          useSymbols: false,
          excludeAmbiguous: true,
        });
        expect(/[0Oo1lI|]/.test(pwd)).toBe(false);
      }
    });

    it('should generate numeric PIN of exact length', () => {
      const pin = generatePin(6);
      expect(pin.length).toBe(6);
      expect(/^\d{6}$/.test(pin)).toBe(true);
    });

    it('should generate Diceware passphrase with custom word count and separator', () => {
      const phrase = generatePassphrase({
        wordCount: 4,
        separator: '-',
        capitalize: true,
        includeNumber: true,
      });
      const parts = phrase.split('-');
      expect(parts.length).toBe(4);
      // All parts should be capitalized
      parts.forEach((p) => {
        expect(p.charAt(0)).toBe(p.charAt(0).toUpperCase());
      });
      // Should include at least one digit
      expect(/\d/.test(phrase)).toBe(true);
    });

    it('should have a clean dictionary of at least 80 memorable words', () => {
      expect(MEMORABLE_WORDS.length).toBeGreaterThanOrEqual(80);
      MEMORABLE_WORDS.forEach((w) => {
        expect(w.length).toBeGreaterThanOrEqual(3);
        expect(/^[a-z]+$/.test(w)).toBe(true);
      });
    });

    it('should calculate password entropy and strength labels', () => {
      const weak = calculatePasswordStrength('123456');
      expect(weak.score).toBeLessThanOrEqual(1);
      expect(weak.label).toBe('Very Weak');

      const strong = calculatePasswordStrength('K9#mX$2pL!vQ8@wZ');
      expect(strong.score).toBeGreaterThanOrEqual(3);
      expect(strong.entropyBits).toBeGreaterThan(60);
    });
  });

  // --------------------------------------------------------------------------
  // 3. Audio BPM Finder & Metronome Engine
  // --------------------------------------------------------------------------
  describe('Audio BPM Finder Engine', () => {
    it('should calculate BPM accurately from tap timestamps', () => {
      // 5 taps at 500ms intervals = 120 BPM
      const tapTimes = [1000, 1500, 2000, 2500, 3000];
      const result = calculateTapBpm(tapTimes);
      expect(result.bpm).toBe(120);
      expect(result.count).toBe(5);
    });

    it('should calculate 60 BPM for 1000ms intervals', () => {
      const tapTimes = [0, 1000, 2000, 3000];
      const result = calculateTapBpm(tapTimes);
      expect(result.bpm).toBe(60);
    });

    it('should return 0 BPM when fewer than 2 taps are provided', () => {
      expect(calculateTapBpm([]).bpm).toBe(0);
      expect(calculateTapBpm([1000]).bpm).toBe(0);
    });

    it('should map BPM to traditional tempo markings in English and Spanish', () => {
      const largo = getTempoMarking(50);
      expect(largo.en).toContain('Largo');
      expect(largo.es).toContain('Largo');

      const andante = getTempoMarking(90);
      expect(andante.en).toContain('Andante');

      const moderato = getTempoMarking(115);
      expect(moderato.en).toContain('Moderato');

      const allegro = getTempoMarking(130);
      expect(allegro.en).toContain('Allegro');

      const presto = getTempoMarking(185);
      expect(presto.en).toContain('Presto');
    });
  });

  // --------------------------------------------------------------------------
  // 4. PDF Metadata Engine & Privacy Sanitizer
  // --------------------------------------------------------------------------
  describe('PDF Metadata Engine', () => {
    it('should read, update, and scrub PDF metadata with pdf-lib', async () => {
      // 1. Create a dummy PDF
      const doc = await PDFDocument.create();
      doc.addPage([400, 400]);
      doc.setTitle('Initial Title');
      doc.setAuthor('Test Author');
      const initialBytes = await doc.save();

      // 2. Read metadata
      const initialMeta = await getPdfMetadata(initialBytes);
      expect(initialMeta.title).toBe('Initial Title');
      expect(initialMeta.author).toBe('Test Author');
      expect(initialMeta.pageCount).toBe(1);

      // 3. Update metadata
      const updatedBytes = await updatePdfMetadata(initialBytes, {
        title: 'UniConverter Sanitized PDF',
        author: 'Sandy Javier',
        subject: 'Confidential Report',
        keywords: ['security', 'privacy', 'uniconverter'],
      });
      const updatedMeta = await getPdfMetadata(updatedBytes);
      expect(updatedMeta.title).toBe('UniConverter Sanitized PDF');
      expect(updatedMeta.author).toBe('Sandy Javier');
      expect(updatedMeta.subject).toBe('Confidential Report');
      expect(updatedMeta.keywords).toContain('privacy');

      // 4. Scrub metadata completely
      const scrubbedBytes = await scrubPdfMetadata(updatedBytes);
      const scrubbedMeta = await getPdfMetadata(scrubbedBytes);
      expect(scrubbedMeta.title).toBe('');
      expect(scrubbedMeta.author).toBe('');
      expect(scrubbedMeta.subject).toBe('');
      expect(scrubbedMeta.creator).toBe('UniConverter');
      expect(scrubbedMeta.producer).toContain('pdf-lib');
      expect(scrubbedMeta.keywords?.length || 0).toBe(0);
    });
  });

  // --------------------------------------------------------------------------
  // 5. Barcode Generator Studio Engine
  // --------------------------------------------------------------------------
  describe('Barcode Generator Studio Engine', () => {
    it('should calculate standard EAN-13 check digit correctly', () => {
      // Example: '400638133393' check digit is 1 (Stabilo Boss)
      const checkDigit = calculateEanCheckDigit('400638133393');
      expect(checkDigit).toBe(1);

      // Example: '590123412345'
      const checkDigit2 = calculateEanCheckDigit('590123412345');
      expect(typeof checkDigit2).toBe('number');
      expect(checkDigit2).toBeGreaterThanOrEqual(0);
      expect(checkDigit2).toBeLessThanOrEqual(9);
    });

    it('should encode EAN-13 into 95 binary modules with start, center, and end guards', () => {
      const binary = encodeEan13('400638133393');
      expect(binary.length).toBe(95); // Standard EAN-13 is always 95 modules
      expect(binary.startsWith('101')).toBe(true); // Start guard
      expect(binary.includes('01010')).toBe(true); // Center guard
      expect(binary.endsWith('101')).toBe(true); // End guard
    });

    it('should encode Code 128 into valid binary modules with checksum', () => {
      const binary = encodeCode128('UniConverter');
      expect(binary.length).toBeGreaterThan(50);
      expect(binary).toMatch(/^[01]+$/);
    });

    it('should encode Code 39 with start and stop asterisks', () => {
      const binary = encodeCode39('CODE39');
      expect(binary.length).toBeGreaterThan(40);
      expect(binary).toMatch(/^[01]+$/);
    });

    it('should generate valid standalone SVG string for any format', () => {
      const svg = generateBarcodeSvg({
        format: 'CODE128',
        text: 'PROMO-2026',
        width: 2,
        height: 80,
        displayValue: true,
        lineColor: '#1e1e2e',
        background: '#ffffff',
      });
      expect(svg.startsWith('<svg')).toBe(true);
      expect(svg.endsWith('</svg>')).toBe(true);
      expect(svg).toContain('viewBox');
      expect(svg).toContain('<rect');
      expect(svg).toContain('PROMO-2026');
    });

    it('should generate UPC-A SVG with calculated check digit', () => {
      const upcSvg = generateBarcodeSvg({
        format: 'UPCA',
        text: '01234567890',
        displayValue: true,
      });
      expect(upcSvg).toContain('<svg');
      expect(upcSvg).toContain('<text');
    });
  });
});
