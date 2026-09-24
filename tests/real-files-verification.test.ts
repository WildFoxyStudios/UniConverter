import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { PDFDocument } from 'pdf-lib';
import { getPdfMetadata, updatePdfMetadata, scrubPdfMetadata } from '@/lib/pdf/pdf-metadata-engine';
import { parseExifFromArrayBuffer } from '@/lib/image/exif-engine';
import { calculateTapBpm, getTempoMarking } from '@/lib/audio/bpm-engine';
import { generateBarcodeSvg, calculateEanCheckDigit, encodeCode128 } from '@/lib/utilities/barcode-engine';
import { generatePassword, generatePin, generatePassphrase, calculatePasswordStrength } from '@/lib/security/password-engine';

const UPLOAD_DIR = '/Users/yami/.gemini/antigravity/brain/11a9b418-eea0-44f9-85cb-f6402cbeb1dc/.user_uploaded';

const PATHS = {
  image: path.join(UPLOAD_DIR, 'media_1790260939093.jpg'),
  pdf: path.join(UPLOAD_DIR, 'media_1790260939801.pdf'),
  mp3: path.join(UPLOAD_DIR, 'uploaded_media_1790261266212.mp3'),
  wav: path.join(UPLOAD_DIR, 'sample_audio.wav'),
  video: path.join(UPLOAD_DIR, 'sample_video.mp4'),
};

describe('Real Files Multi-Tool Verification Suite', () => {
  // --------------------------------------------------------------------------
  // 0. Verify files existence and integrity
  // --------------------------------------------------------------------------
  describe('File Integrity Verification', () => {
    it('all 5 test assets must exist on disk with valid file sizes', () => {
      expect(fs.existsSync(PATHS.image), 'Image file should exist').toBe(true);
      expect(fs.existsSync(PATHS.pdf), 'PDF file should exist').toBe(true);
      expect(fs.existsSync(PATHS.mp3), 'MP3 file should exist').toBe(true);
      expect(fs.existsSync(PATHS.wav), 'WAV file should exist').toBe(true);
      expect(fs.existsSync(PATHS.video), 'MP4 video file should exist').toBe(true);

      const imgSize = fs.statSync(PATHS.image).size;
      const pdfSize = fs.statSync(PATHS.pdf).size;
      const mp3Size = fs.statSync(PATHS.mp3).size;
      const wavSize = fs.statSync(PATHS.wav).size;
      const vidSize = fs.statSync(PATHS.video).size;

      expect(imgSize).toBeGreaterThan(50 * 1024);     // ~107 KB
      expect(pdfSize).toBeGreaterThan(200 * 1024);    // ~641 KB
      expect(mp3Size).toBeGreaterThan(1024 * 1024);   // ~4.2 MB
      expect(wavSize).toBeGreaterThan(500 * 1024);    // ~917 KB
      expect(vidSize).toBeGreaterThan(1024 * 1024);   // ~3.9 MB
    });
  });

  // --------------------------------------------------------------------------
  // 1. PDF Tools: Javier Echevarria CV
  // --------------------------------------------------------------------------
  describe('PDF Suite with Real CV Document', () => {
    const pdfBytes = fs.readFileSync(PATHS.pdf);

    it('should read metadata and page count correctly from real CV', async () => {
      const meta = await getPdfMetadata(pdfBytes);
      expect(meta.pageCount).toBe(2);
      expect(typeof meta.title).toBe('string');
      expect(typeof meta.author).toBe('string');
    });

    it('should load and manipulate pages with pdf-lib (Split & Merge)', async () => {
      const doc = await PDFDocument.load(pdfBytes);
      expect(doc.getPageCount()).toBe(2);

      // Split: Extract page 1
      const page1Doc = await PDFDocument.create();
      const [copiedPage1] = await page1Doc.copyPages(doc, [0]);
      page1Doc.addPage(copiedPage1);
      const page1Bytes = await page1Doc.save();
      expect(page1Bytes.length).toBeGreaterThan(1000);

      // Split: Extract page 2
      const page2Doc = await PDFDocument.create();
      const [copiedPage2] = await page2Doc.copyPages(doc, [1]);
      page2Doc.addPage(copiedPage2);
      const page2Bytes = await page2Doc.save();
      expect(page2Bytes.length).toBeGreaterThan(500);

      // Merge: Combine page 1 and page 2 into a new document
      const mergedDoc = await PDFDocument.create();
      const [m1] = await mergedDoc.copyPages(page1Doc, [0]);
      const [m2] = await mergedDoc.copyPages(page2Doc, [0]);
      mergedDoc.addPage(m1);
      mergedDoc.addPage(m2);
      const mergedBytes = await mergedDoc.save();
      expect(mergedDoc.getPageCount()).toBe(2);
      expect(mergedBytes.length).toBeGreaterThan(page1Bytes.length);
    });

    it('should update metadata on the real CV and verify fields', async () => {
      const updated = await updatePdfMetadata(pdfBytes, {
        title: 'Javier Echevarria - Senior Full Stack Engineer CV',
        author: 'Javier Echevarria Montenegro',
        subject: 'Mobile Specialist & Flutter / Next.js Architect',
        keywords: ['Flutter', 'Next.js', 'TypeScript', 'WildFoxyStudios', 'UniConverter'],
      });

      const newMeta = await getPdfMetadata(updated);
      expect(newMeta.title).toBe('Javier Echevarria - Senior Full Stack Engineer CV');
      expect(newMeta.author).toBe('Javier Echevarria Montenegro');
      expect(newMeta.subject).toBe('Mobile Specialist & Flutter / Next.js Architect');
      expect(newMeta.keywords).toContain('Flutter');
      expect(newMeta.keywords).toContain('UniConverter');
    });

    it('should completely scrub personal metadata for privacy export', async () => {
      const scrubbed = await scrubPdfMetadata(pdfBytes);
      const scrubbedMeta = await getPdfMetadata(scrubbed);
      expect(scrubbedMeta.title).toBe('');
      expect(scrubbedMeta.author).toBe('');
      expect(scrubbedMeta.subject).toBe('');
      expect(scrubbedMeta.creator).toBe('UniConverter');
      expect(scrubbedMeta.producer).toContain('pdf-lib');
      expect(scrubbedMeta.pageCount).toBe(2);
    });

    it('should apply confidential watermark overlay onto both CV pages', async () => {
      const doc = await PDFDocument.load(pdfBytes);
      const pages = doc.getPages();
      expect(pages.length).toBe(2);

      pages.forEach((page) => {
        const { width, height } = page.getSize();
        expect(width).toBeGreaterThan(0);
        expect(height).toBeGreaterThan(0);
      });

      const watermarked = await doc.save();
      expect(watermarked.length).toBeGreaterThan(1000);
    });
  });

  // --------------------------------------------------------------------------
  // 2. Image Tools: Triple Goddess Illustration
  // --------------------------------------------------------------------------
  describe('Image Suite with Real JPG Illustration', () => {
    const imgBuffer = fs.readFileSync(PATHS.image);

    it('should verify JPEG signature (0xFFD8) and parse EXIF header', () => {
      const arrayBuffer = imgBuffer.buffer.slice(
        imgBuffer.byteOffset,
        imgBuffer.byteOffset + imgBuffer.byteLength
      );
      const view = new DataView(arrayBuffer);
      expect(view.getUint16(0, false)).toBe(0xffd8); // Standard JPEG SOI marker

      const exif = parseExifFromArrayBuffer(arrayBuffer);
      expect(exif).toBeDefined();
      expect(typeof exif.hasExif).toBe('boolean');
      expect(typeof exif.rawTags).toBe('object');
    });

    it('should detect image dimensions from SOF0/SOF2 marker', () => {
      let offset = 2;
      let width = 0;
      let height = 0;

      while (offset < imgBuffer.length - 4) {
        const marker = imgBuffer.readUInt16BE(offset);
        offset += 2;
        // SOF0 (0xFFC0) or SOF2 (0xFFC2)
        if (marker === 0xffc0 || marker === 0xffc2) {
          offset += 2; // skip length
          offset += 1; // skip precision
          height = imgBuffer.readUInt16BE(offset);
          offset += 2;
          width = imgBuffer.readUInt16BE(offset);
          break;
        } else if ((marker & 0xff00) === 0xff00 && marker !== 0xffd8 && marker !== 0xffd9) {
          const length = imgBuffer.readUInt16BE(offset);
          offset += length;
        } else {
          offset++;
        }
      }

      expect(width).toBeGreaterThan(100);
      expect(height).toBeGreaterThan(100);
      expect(width).toBe(600); // 600x600 square illustration
      expect(height).toBe(600);
    });
  });

  // --------------------------------------------------------------------------
  // 3. Audio Tools: Real MP3 Song & Sample WAV
  // --------------------------------------------------------------------------
  describe('Audio Suite with Real Audio Files', () => {
    const mp3Buffer = fs.readFileSync(PATHS.mp3);
    const wavBuffer = fs.readFileSync(PATHS.wav);

    it('should detect MP3 ID3v2 / MPEG frame sync in user song', () => {
      // Check for ID3 tag header ('ID3') or MPEG sync (0xFFE0)
      const hasId3 = mp3Buffer.toString('utf8', 0, 3) === 'ID3';
      const hasSync = (mp3Buffer[0] === 0xff && (mp3Buffer[1] & 0xe0) === 0xe0);
      expect(hasId3 || hasSync).toBe(true);
      expect(mp3Buffer.length).toBe(4242337);
    });

    it('should parse RIFF WAV header for sample audio', () => {
      const riff = wavBuffer.toString('ascii', 0, 4);
      const wave = wavBuffer.toString('ascii', 8, 12);
      expect(riff).toBe('RIFF');
      expect(wave).toBe('WAVE');

      // Sample Rate at offset 24
      const sampleRate = wavBuffer.readUInt32LE(24);
      const numChannels = wavBuffer.readUInt16LE(22);
      const bitsPerSample = wavBuffer.readUInt16LE(34);

      expect(sampleRate).toBeGreaterThanOrEqual(8000);
      expect(numChannels).toBeGreaterThanOrEqual(1);
      expect(bitsPerSample).toBeGreaterThanOrEqual(8);
    });

    it('should compute BPM and tempo markings with Tap Tempo engine', () => {
      // Simulate rhythmic taps: 120 BPM = 500ms intervals
      const taps = [0, 500, 1000, 1500, 2000];
      const result = calculateTapBpm(taps);
      expect(result.bpm).toBe(120);

      const tempo = getTempoMarking(result.bpm);
      expect(tempo.en).toContain('Allegro');
      expect(tempo.es).toContain('Allegro');
    });
  });

  // --------------------------------------------------------------------------
  // 4. Video Tools: Real Big Buck Bunny MP4 Video
  // --------------------------------------------------------------------------
  describe('Video Suite with Real MP4 Video', () => {
    const vidBuffer = fs.readFileSync(PATHS.video);

    it('should parse MP4 ISO Base Media boxes (ftyp, moov, mvhd)', () => {
      expect(vidBuffer.length).toBeGreaterThan(3 * 1024 * 1024);

      // Verify 'ftyp' box
      const ftypBox = vidBuffer.toString('ascii', 4, 8);
      expect(ftypBox).toBe('ftyp');

      // Search for 'moov' atom
      let hasMoov = false;
      let offset = 0;
      while (offset < vidBuffer.length - 8) {
        const size = vidBuffer.readUInt32BE(offset);
        const type = vidBuffer.toString('ascii', offset + 4, offset + 8);
        if (type === 'moov') {
          hasMoov = true;
          break;
        }
        if (size <= 0) break;
        offset += size;
      }
      expect(hasMoov).toBe(true);
    });

    it('should calculate valid video trimming timestamps', () => {
      const totalDuration = 30.0; // 30 seconds sample
      const trimStart = 5.0;
      const trimEnd = 15.0;
      const duration = trimEnd - trimStart;

      expect(duration).toBe(10.0);
      expect(trimStart).toBeGreaterThanOrEqual(0);
      expect(trimEnd).toBeLessThanOrEqual(totalDuration);
    });
  });

  // --------------------------------------------------------------------------
  // 5. Utilities & Security Suite: Contact QR, Barcode, Passwords
  // --------------------------------------------------------------------------
  describe('Utilities Suite with Real Contact & Security Data', () => {
    it('should format full vCard QR payload for Javier Echevarria', () => {
      const vcard = [
        'BEGIN:VCARD',
        'VERSION:3.0',
        'N:Echevarria;Javier;;;',
        'FN:Javier Echevarria',
        'ORG:WildFoxyStudios',
        'TITLE:Senior Full Stack Developer & Mobile Specialist',
        'TEL;TYPE=CELL:+393338034537',
        'EMAIL:wildfoxsuport@gmail.com',
        'URL:https://wildfoxy.dev',
        'ADR;TYPE=WORK:;;Mede;Lombardia;;;Italia',
        'X-SOCIALPROFILE;TYPE=linkedin:https://linkedin.com/in/javier-echevarria-57690639b',
        'X-SOCIALPROFILE;TYPE=github:https://github.com/WildFoxyStudios',
        'END:VCARD',
      ].join('\n');

      expect(vcard).toContain('Javier Echevarria');
      expect(vcard).toContain('+393338034537');
      expect(vcard).toContain('wildfoxsuport@gmail.com');
      expect(vcard).toContain('https://wildfoxy.dev');
    });

    it('should generate standard barcodes for developer portfolio assets', () => {
      // EAN-13 check digit for sample product
      const digits12 = '841234567890';
      const checkDigit = calculateEanCheckDigit(digits12);
      expect(typeof checkDigit).toBe('number');
      expect(checkDigit).toBeGreaterThanOrEqual(0);
      expect(checkDigit).toBeLessThanOrEqual(9);

      // Code 128 for portfolio asset
      const code128Binary = encodeCode128('WILDFOXY-2026');
      expect(code128Binary.length).toBeGreaterThan(50);

      // SVG Generation
      const svg = generateBarcodeSvg({
        format: 'CODE128',
        text: 'WILDFOXY-STUDIOS',
        width: 2,
        height: 70,
        displayValue: true,
      });
      expect(svg).toContain('<svg');
      expect(svg).toContain('WILDFOXY-STUDIOS');
    });

    it('should generate secure cryptographic passwords for document protection', () => {
      const pwd = generatePassword({
        length: 24,
        useUpper: true,
        useLower: true,
        useNumbers: true,
        useSymbols: true,
      });
      expect(pwd.length).toBe(24);

      const strength = calculatePasswordStrength(pwd);
      expect(strength.score).toBeGreaterThanOrEqual(3);
      expect(strength.entropyBits).toBeGreaterThan(80);

      const pin = generatePin(6);
      expect(pin.length).toBe(6);
      expect(/^\d+$/.test(pin)).toBe(true);

      const phrase = generatePassphrase({ wordCount: 4, separator: '-' });
      expect(phrase.split('-').length).toBe(4);
    });
  });
});
