// UniConverter PDF Signature Engine
// Created by Sandy Javier Echevarria Montenegro • Wildfoxy Studios

import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';

export interface SignaturePlacement {
  pageNumber: number; // 1-indexed
  x: number; // in PDF points
  y: number; // in PDF points
  width: number;
  height: number;
}

export async function signPdfWithImage(
  pdfBytes: ArrayBuffer,
  signaturePngBytes: ArrayBuffer,
  placement: SignaturePlacement
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
  const pngImage = await pdfDoc.embedPng(signaturePngBytes);

  const pages = pdfDoc.getPages();
  const pageIndex = Math.max(0, Math.min(pages.length - 1, placement.pageNumber - 1));
  const targetPage = pages[pageIndex];

  targetPage.drawImage(pngImage, {
    x: placement.x,
    y: placement.y,
    width: placement.width,
    height: placement.height,
  });

  return await pdfDoc.save();
}

export async function signPdfWithText(
  pdfBytes: ArrayBuffer,
  text: string,
  placement: SignaturePlacement,
  colorRgb: { r: number; g: number; b: number } = { r: 0.05, g: 0.1, b: 0.3 }
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
  const font = await pdfDoc.embedFont(StandardFonts.TimesRomanItalic);

  const pages = pdfDoc.getPages();
  const pageIndex = Math.max(0, Math.min(pages.length - 1, placement.pageNumber - 1));
  const targetPage = pages[pageIndex];

  targetPage.drawText(text, {
    x: placement.x,
    y: placement.y,
    size: Math.max(12, Math.min(36, placement.height * 0.7)),
    font,
    color: rgb(colorRgb.r, colorRgb.g, colorRgb.b),
  });

  return await pdfDoc.save();
}
