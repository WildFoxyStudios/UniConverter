import { describe, it, expect } from 'vitest';
import { PDFDocument, degrees } from 'pdf-lib';
import { parsePageRanges, mergePdfs, splitPdf, rotatePdf } from '@/lib/pdf/pdf-engine';

describe('PDF Engine Suite', () => {
  describe('parsePageRanges', () => {
    it('should parse single pages and page ranges into zero-based indices', () => {
      const totalPages = 10;
      // "1-3, 5, 8-10" should yield 0, 1, 2, 4, 7, 8, 9
      const indices = parsePageRanges('1-3, 5, 8-10', totalPages);
      expect(indices).toEqual([0, 1, 2, 4, 7, 8, 9]);

      // Out of bounds handling
      const outOfBounds = parsePageRanges('0, 1, 15, 9-12', totalPages);
      expect(outOfBounds).toEqual([0, 8, 9]);

      // Empty string
      expect(parsePageRanges('', totalPages)).toEqual([]);
    });
  });

  describe('PDF Creation and Manipulation via pdf-lib', () => {
    it('should create a valid PDF document with multiple pages and text', async () => {
      const doc = await PDFDocument.create();
      const page1 = doc.addPage([595.28, 841.89]);
      page1.drawText('Test Page 1');
      const page2 = doc.addPage([595.28, 841.89]);
      page2.drawText('Test Page 2');

      const bytes = await doc.save();
      expect(bytes.length).toBeGreaterThan(0);

      // Reload and inspect
      const loaded = await PDFDocument.load(bytes);
      expect(loaded.getPageCount()).toBe(2);
    });

    it('should merge multiple PDF documents into a single unified document', async () => {
      // Create doc 1
      const doc1 = await PDFDocument.create();
      doc1.addPage([500, 500]);
      const bytes1 = (await doc1.save()).buffer;

      // Create doc 2
      const doc2 = await PDFDocument.create();
      doc2.addPage([500, 500]);
      doc2.addPage([500, 500]);
      const bytes2 = (await doc2.save()).buffer;

      // Merge
      const mergedBytes = await mergePdfs([bytes1 as ArrayBuffer, bytes2 as ArrayBuffer]);
      const mergedDoc = await PDFDocument.load(mergedBytes);
      expect(mergedDoc.getPageCount()).toBe(3);
    });

    it('should split a PDF and extract selected pages', async () => {
      const doc = await PDFDocument.create();
      for (let i = 1; i <= 5; i++) {
        const page = doc.addPage([400, 400]);
        page.drawText(`Page ${i}`);
      }
      const originalBytes = (await doc.save()).buffer;

      // Split pages 2 and 4 (range "2, 4")
      const splitBytes = await splitPdf(originalBytes as ArrayBuffer, '2, 4');
      const splitDoc = await PDFDocument.load(splitBytes);
      expect(splitDoc.getPageCount()).toBe(2);
    });

    it('should rotate pages in a PDF document', async () => {
      const doc = await PDFDocument.create();
      doc.addPage([400, 400]);
      const originalBytes = (await doc.save()).buffer;

      // Rotate 90 degrees
      const rotatedBytes = await rotatePdf(originalBytes as ArrayBuffer, 90);
      const rotatedDoc = await PDFDocument.load(rotatedBytes);
      const page = rotatedDoc.getPage(0);
      expect(page.getRotation().angle).toBe(90);
    });
  });
});
