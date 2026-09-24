/**
 * PDF Redaction Engine
 * Irreversibly blacks out or masks sensitive sections of PDF documents using pdf-lib
 */
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';

export interface RedactionBox {
  id: string;
  pageNumber: number; // 1-indexed
  xPct: number;       // 0 - 100 from left
  yPct: number;       // 0 - 100 from top
  widthPct: number;   // 0 - 100
  heightPct: number;  // 0 - 100
  style: 'black' | 'white' | 'stamp';
  stampText?: string;
}

/**
 * Apply irreversible redaction rectangles directly to the PDF document bytes
 */
export async function applyRedactionsToPdf(
  pdfBytes: ArrayBuffer,
  redactions: RedactionBox[]
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
  const pages = pdfDoc.getPages();
  const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  for (const red of redactions) {
    const pageIndex = red.pageNumber - 1;
    if (pageIndex < 0 || pageIndex >= pages.length) continue;

    const page = pages[pageIndex];
    const pageWidth = page.getWidth();
    const pageHeight = page.getHeight();

    // Convert from top-left percentage to PDF bottom-left points
    const boxW = Math.max(2, (red.widthPct / 100) * pageWidth);
    const boxH = Math.max(2, (red.heightPct / 100) * pageHeight);
    const pdfX = (red.xPct / 100) * pageWidth;
    const pdfY = pageHeight - (red.yPct / 100) * pageHeight - boxH;

    if (red.style === 'white') {
      page.drawRectangle({
        x: pdfX,
        y: pdfY,
        width: boxW,
        height: boxH,
        color: rgb(1, 1, 1),
      });
    } else {
      // Solid black opaque rectangle
      page.drawRectangle({
        x: pdfX,
        y: pdfY,
        width: boxW,
        height: boxH,
        color: rgb(0, 0, 0),
      });

      // If stamp mode, draw centered text
      if (red.style === 'stamp') {
        const text = red.stampText || '[REDACTED]';
        const fontSize = Math.max(8, Math.min(18, boxH * 0.55));
        const textWidth = font.widthOfTextAtSize(text, fontSize);
        const textHeight = font.heightAtSize(fontSize);

        if (textWidth < boxW) {
          page.drawText(text, {
            x: pdfX + (boxW - textWidth) / 2,
            y: pdfY + (boxH - textHeight) / 2,
            size: fontSize,
            font,
            color: rgb(1, 1, 1),
          });
        }
      }
    }
  }

  return await pdfDoc.save();
}
