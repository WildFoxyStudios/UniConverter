/**
 * PDF Metadata Engine & Privacy Sanitizer
 * Read, edit, and scrub metadata tags from PDF documents client-side using pdf-lib
 */
import { PDFDocument } from 'pdf-lib';

export interface PdfMetadata {
  title?: string;
  author?: string;
  subject?: string;
  keywords?: string[];
  creator?: string;
  producer?: string;
  creationDate?: Date;
  modificationDate?: Date;
  pageCount: number;
}

/**
 * Extracts all metadata information from PDF bytes
 */
export async function getPdfMetadata(pdfBytes: ArrayBuffer | Uint8Array): Promise<PdfMetadata> {
  const doc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });

  const rawKeywords = doc.getKeywords();
  let keywords: string[] = [];
  if (rawKeywords) {
    keywords = rawKeywords.split(/[,;\s]+/).filter(Boolean);
  }

  return {
    title: doc.getTitle() || '',
    author: doc.getAuthor() || '',
    subject: doc.getSubject() || '',
    keywords,
    creator: doc.getCreator() || '',
    producer: doc.getProducer() || '',
    creationDate: doc.getCreationDate(),
    modificationDate: doc.getModificationDate(),
    pageCount: doc.getPageCount(),
  };
}

/**
 * Updates PDF metadata fields and returns modified PDF bytes
 */
export async function updatePdfMetadata(
  pdfBytes: ArrayBuffer | Uint8Array,
  newMeta: Partial<Omit<PdfMetadata, 'pageCount'>>
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });

  if (newMeta.title !== undefined) doc.setTitle(newMeta.title);
  if (newMeta.author !== undefined) doc.setAuthor(newMeta.author);
  if (newMeta.subject !== undefined) doc.setSubject(newMeta.subject);
  if (newMeta.keywords !== undefined) doc.setKeywords(newMeta.keywords);
  if (newMeta.creator !== undefined) doc.setCreator(newMeta.creator);
  if (newMeta.producer !== undefined) doc.setProducer(newMeta.producer);
  if (newMeta.creationDate !== undefined) doc.setCreationDate(newMeta.creationDate);
  if (newMeta.modificationDate !== undefined) doc.setModificationDate(newMeta.modificationDate);

  return await doc.save();
}

/**
 * Irreversibly scrubs all author, creator, software, and document metadata for maximum anonymity
 */
export async function scrubPdfMetadata(pdfBytes: ArrayBuffer | Uint8Array): Promise<Uint8Array> {
  const doc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });

  doc.setTitle('');
  doc.setAuthor('');
  doc.setSubject('');
  doc.setKeywords([]);
  doc.setCreator('UniConverter');
  doc.setProducer('UniConverter');
  doc.setCreationDate(new Date(0)); // Epoch time
  doc.setModificationDate(new Date(0));

  return await doc.save();
}
