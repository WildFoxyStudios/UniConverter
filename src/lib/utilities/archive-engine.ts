import JSZip from 'jszip';

export interface ExtractedFileItem {
  name: string;
  relativePath: string;
  isDir: boolean;
  size: number;
  date: Date;
  blob?: Blob;
}

export async function extractZipArchive(
  file: File | Blob
): Promise<{ files: ExtractedFileItem[]; totalFiles: number }> {
  const zip = new JSZip();
  const loadedZip = await zip.loadAsync(file);

  const files: ExtractedFileItem[] = [];
  const entries = Object.keys(loadedZip.files);

  for (const relativePath of entries) {
    const zipEntry = loadedZip.files[relativePath];
    if (zipEntry.dir) {
      files.push({
        name: relativePath.split('/').filter(Boolean).pop() || relativePath,
        relativePath,
        isDir: true,
        size: 0,
        date: zipEntry.date,
      });
    } else {
      const blob = await zipEntry.async('blob');
      files.push({
        name: relativePath.split('/').pop() || relativePath,
        relativePath,
        isDir: false,
        size: blob.size,
        date: zipEntry.date,
        blob,
      });
    }
  }

  return {
    files: files.sort((a, b) => (b.isDir ? 1 : 0) - (a.isDir ? 1 : 0)),
    totalFiles: files.filter((f) => !f.isDir).length,
  };
}
