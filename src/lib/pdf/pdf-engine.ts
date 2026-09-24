import { PDFDocument, rgb, degrees, StandardFonts, PageSizes } from 'pdf-lib';

/**
 * Combines multiple PDF ArrayBuffers into a single document
 */
export async function mergePdfs(pdfBuffers: ArrayBuffer[]): Promise<Uint8Array> {
  const mergedPdf = await PDFDocument.create();

  for (const buffer of pdfBuffers) {
    const srcDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });
    const pageIndices = srcDoc.getPageIndices();
    const copiedPages = await mergedPdf.copyPages(srcDoc, pageIndices);
    copiedPages.forEach((page) => mergedPdf.addPage(page));
  }

  return await mergedPdf.save();
}

/**
 * Splits a PDF document by extracting page indices or range strings (e.g. "1-3, 5, 8")
 */
export async function splitPdf(
  pdfBuffer: ArrayBuffer,
  rangeExpression: string
): Promise<Uint8Array> {
  const srcDoc = await PDFDocument.load(pdfBuffer, { ignoreEncryption: true });
  const totalPages = srcDoc.getPageCount();

  const selectedZeroIndices = parsePageRanges(rangeExpression, totalPages);
  if (selectedZeroIndices.length === 0) {
    throw new Error('No se han seleccionado páginas válidas');
  }

  const newDoc = await PDFDocument.create();
  const copiedPages = await newDoc.copyPages(srcDoc, selectedZeroIndices);
  copiedPages.forEach((page) => newDoc.addPage(page));

  return await newDoc.save();
}

/**
 * Helper to parse range string like "1-3, 5, 7-9" into zero-based array of indices
 */
export function parsePageRanges(rangeStr: string, totalPages: number): number[] {
  const indices = new Set<number>();
  const parts = rangeStr.split(',').map((p) => p.trim());

  for (const part of parts) {
    if (!part) continue;
    if (part.includes('-')) {
      const [startStr, endStr] = part.split('-');
      const start = Math.max(1, parseInt(startStr, 10) || 1);
      const end = Math.min(totalPages, parseInt(endStr, 10) || totalPages);
      for (let i = start; i <= end; i++) {
        indices.add(i - 1);
      }
    } else {
      const pageNum = parseInt(part, 10);
      if (!isNaN(pageNum) && pageNum >= 1 && pageNum <= totalPages) {
        indices.add(pageNum - 1);
      }
    }
  }

  return Array.from(indices).sort((a, b) => a - b);
}

/**
 * Rotates pages in a PDF by a given degree (90, 180, 270)
 */
export async function rotatePdf(
  pdfBuffer: ArrayBuffer,
  rotationAngle: number,
  pageIndices?: number[]
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(pdfBuffer, { ignoreEncryption: true });
  const pages = doc.getPages();

  pages.forEach((page, idx) => {
    if (!pageIndices || pageIndices.includes(idx)) {
      const currentRotation = page.getRotation().angle;
      page.setRotation(degrees((currentRotation + rotationAngle) % 360));
    }
  });

  return await doc.save();
}

export interface ImageToPdfItem {
  dataUrl: string;
  name: string;
}

export interface ImageToPdfOptions {
  pageSize?: 'a4' | 'letter' | 'fit';
  orientation?: 'portrait' | 'landscape';
  margin?: number; // 0, 10, 20
}

/**
 * Converts images (JPG/PNG) into a clean, formatted PDF document
 */
export async function imagesToPdf(
  images: ImageToPdfItem[],
  options: ImageToPdfOptions = {}
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const margin = options.margin !== undefined ? options.margin : 20;

  for (const imgItem of images) {
    let embeddedImg;
    const isPng = imgItem.dataUrl.startsWith('data:image/png');

    // Extract binary bytes from data URL
    const base64Data = imgItem.dataUrl.split(',')[1];
    const binaryStr = atob(base64Data);
    const bytes = new Uint8Array(binaryStr.length);
    for (let i = 0; i < binaryStr.length; i++) {
      bytes[i] = binaryStr.charCodeAt(i);
    }

    if (isPng) {
      embeddedImg = await pdfDoc.embedPng(bytes);
    } else {
      embeddedImg = await pdfDoc.embedJpg(bytes);
    }

    const imgWidth = embeddedImg.width;
    const imgHeight = embeddedImg.height;

    let pageWidth = PageSizes.A4[0];
    let pageHeight = PageSizes.A4[1];

    if (options.pageSize === 'letter') {
      pageWidth = PageSizes.Letter[0];
      pageHeight = PageSizes.Letter[1];
    } else if (options.pageSize === 'fit') {
      pageWidth = imgWidth + margin * 2;
      pageHeight = imgHeight + margin * 2;
    }

    if (options.orientation === 'landscape' && options.pageSize !== 'fit') {
      const tmp = pageWidth;
      pageWidth = pageHeight;
      pageHeight = tmp;
    }

    const page = pdfDoc.addPage([pageWidth, pageHeight]);

    // Scale image while preserving aspect ratio inside margins
    const availableW = pageWidth - margin * 2;
    const availableH = pageHeight - margin * 2;
    const scale = Math.min(availableW / imgWidth, availableH / imgHeight, 1);

    const drawW = imgWidth * scale;
    const drawH = imgHeight * scale;
    const drawX = margin + (availableW - drawW) / 2;
    const drawY = margin + (availableH - drawH) / 2;

    page.drawImage(embeddedImg, {
      x: drawX,
      y: drawY,
      width: drawW,
      height: drawH,
    });
  }

  return await pdfDoc.save();
}

/**
 * Stamps watermark text diagonally across all pages of a PDF
 */
export async function watermarkPdf(
  pdfBuffer: ArrayBuffer,
  text: string,
  options: { opacity?: number; fontSize?: number; colorHex?: string } = {}
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(pdfBuffer, { ignoreEncryption: true });
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const pages = doc.getPages();

  const fontSize = options.fontSize || 50;
  const opacity = options.opacity !== undefined ? options.opacity : 0.3;

  for (const page of pages) {
    const { width, height } = page.getSize();
    const textWidth = font.widthOfTextAtSize(text, fontSize);
    const textHeight = font.heightAtSize(fontSize);

    page.drawText(text, {
      x: width / 2 - textWidth / 2,
      y: height / 2 - textHeight / 2,
      size: fontSize,
      font,
      color: rgb(0.8, 0.1, 0.1),
      opacity,
      rotate: degrees(45),
    });
  }

  return await doc.save();
}

/**
 * Inserts page numbers (e.g. "Página 1 de 5") on all pages
 */
export async function addPageNumbers(
  pdfBuffer: ArrayBuffer,
  options: {
    format?: string; // e.g. "Página {n} de {total}"
    position?: 'bottom-center' | 'bottom-right' | 'top-right';
    startNumber?: number;
  } = {}
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(pdfBuffer, { ignoreEncryption: true });
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages();
  const total = pages.length;
  const startNum = options.startNumber || 1;
  const format = options.format || 'Página {n} de {total}';
  const pos = options.position || 'bottom-center';

  pages.forEach((page, i) => {
    const pageNum = startNum + i;
    const label = format.replace('{n}', String(pageNum)).replace('{total}', String(total));
    const fontSize = 10;
    const textWidth = font.widthOfTextAtSize(label, fontSize);
    const { width, height } = page.getSize();

    let x = width / 2 - textWidth / 2;
    let y = 20;

    if (pos === 'bottom-right') {
      x = width - textWidth - 30;
      y = 20;
    } else if (pos === 'top-right') {
      x = width - textWidth - 30;
      y = height - 30;
    }

    page.drawText(label, {
      x,
      y,
      size: fontSize,
      font,
      color: rgb(0.3, 0.3, 0.3),
    });
  });

  return await doc.save();
}

/**
 * Reorders or removes pages from a PDF document
 */
export async function organizePdf(
  pdfBuffer: ArrayBuffer,
  pageOrderZeroBased: number[]
): Promise<Uint8Array> {
  const srcDoc = await PDFDocument.load(pdfBuffer, { ignoreEncryption: true });
  const newDoc = await PDFDocument.create();

  const copiedPages = await newDoc.copyPages(srcDoc, pageOrderZeroBased);
  copiedPages.forEach((page) => newDoc.addPage(page));

  return await newDoc.save();
}
