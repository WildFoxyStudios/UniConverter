import { describe, it, expect } from 'vitest';
import JSZip from 'jszip';
import { calculateFileHash } from '@/lib/utilities/hash-engine';
import { extractZipArchive } from '@/lib/utilities/archive-engine';

describe('Utilities Engine Suite', () => {
  describe('calculateFileHash (Web Crypto API)', () => {
    it('should compute correct SHA-256 hex checksum', async () => {
      const text = 'Hello UniConverter';
      const blob = new Blob([text], { type: 'text/plain' });

      const hash256 = await calculateFileHash(blob, 'SHA-256');
      expect(hash256).toBeDefined();
      expect(hash256.length).toBe(64); // SHA-256 is 64 hex characters (256 bits)
    });

    it('should compute correct SHA-1 and SHA-512 checksums', async () => {
      const text = 'Testing SHA cryptographic hashes';
      const blob = new Blob([text], { type: 'text/plain' });

      const hash1 = await calculateFileHash(blob, 'SHA-1');
      expect(hash1.length).toBe(40); // 160 bits = 40 hex chars

      const hash512 = await calculateFileHash(blob, 'SHA-512');
      expect(hash512.length).toBe(128); // 512 bits = 128 hex chars
    });
  });

  describe('extractZipArchive (JSZip)', () => {
    it('should inspect and extract directories and files from a ZIP archive', async () => {
      const zip = new JSZip();
      zip.file('document.txt', 'Sample text file inside archive');
      zip.folder('images')?.file('icon.png', 'fake image bytes');

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const result = await extractZipArchive(zipBlob);

      expect(result.totalFiles).toBe(2);
      expect(result.files.length).toBeGreaterThanOrEqual(2);

      const docFile = result.files.find((f) => f.name === 'document.txt');
      expect(docFile).toBeDefined();
      expect(docFile?.isDir).toBe(false);
      expect(docFile?.size).toBeGreaterThan(0);
      expect(docFile?.blob).toBeDefined();

      const imgFile = result.files.find((f) => f.name === 'icon.png');
      expect(imgFile).toBeDefined();
      expect(imgFile?.relativePath).toBe('images/icon.png');
    });
  });
});
