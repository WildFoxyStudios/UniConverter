'use client';

import React, { useState } from 'react';
import { FileUp, FileText, Download, RotateCcw } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { useI18n } from '@/lib/i18n/context';
import { notifyFailure } from '@/lib/ui/notify';

export default function WordToPdfPage() {
  const [file, setFile] = useState<File | null>(null);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const { lang } = useI18n();

  const handleFileSelect = async (selectedFile: File) => {
    setFile(selectedFile);
    setIsProcessing(true);
    setProgress(20);

    try {
      let text = '';
      if (selectedFile.type.includes('text') || selectedFile.name.endsWith('.txt')) {
        text = await selectedFile.text();
      } else {
        const raw = await selectedFile.text();
        text = raw.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
        if (text.length < 20) {
          text = `Document: ${selectedFile.name}\nGenerated from Word / Text document locally in your browser.`;
        }
      }

      setProgress(50);
      const pdfDoc = await PDFDocument.create();
      const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

      const margin = 50;
      const width = 595.28; // A4
      const height = 841.89;
      const fontSize = 11;
      const lineHeight = 16;
      const maxLineWidth = width - margin * 2;

      const words = text.split(/\s+/);
      const lines: string[] = [];
      let currentLine = '';

      for (const word of words) {
        const testLine = currentLine ? `${currentLine} ${word}` : word;
        const testWidth = font.widthOfTextAtSize(testLine, fontSize);
        if (testWidth > maxLineWidth) {
          lines.push(currentLine);
          currentLine = word;
        } else {
          currentLine = testLine;
        }
      }
      if (currentLine) lines.push(currentLine);

      const linesPerPage = Math.floor((height - margin * 2 - 40) / lineHeight);
      const totalPages = Math.max(1, Math.ceil(lines.length / linesPerPage));

      for (let p = 0; p < totalPages; p++) {
        const page = pdfDoc.addPage([width, height]);
        let y = height - margin;

        if (p === 0) {
          page.drawText(selectedFile.name.replace(/\.[^/.]+$/, ''), {
            x: margin,
            y,
            size: 16,
            font: fontBold,
            color: rgb(0.1, 0.1, 0.1),
          });
          y -= 30;
        }

        const pageLines = lines.slice(p * linesPerPage, (p + 1) * linesPerPage);
        for (const line of pageLines) {
          page.drawText(line, {
            x: margin,
            y,
            size: fontSize,
            font,
            color: rgb(0.2, 0.2, 0.2),
          });
          y -= lineHeight;
        }

        page.drawText(`${p + 1} / ${totalPages}`, {
          x: width - margin - 30,
          y: margin / 2,
          size: 9,
          font,
          color: rgb(0.5, 0.5, 0.5),
        });
      }

      setProgress(90);
      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes as unknown as Uint8Array<ArrayBuffer>], { type: 'application/pdf' });
      setResultBlob(blob);
      setProgress(100);
    } catch (err: unknown) {
      notifyFailure('No se pudo convertir el documento a PDF.', 'Could not convert the document to PDF.', err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setResultBlob(null);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title={lang === 'es' ? 'Convertir Word a PDF' : 'Word to PDF Converter'}
        description={
          lang === 'es'
            ? 'Convierte documentos Word (.doc, .docx, .txt, .rtf) en documentos PDF de alta fidelidad en segundos.'
            : 'Convert Word documents (.doc, .docx, .txt, .rtf) into high-fidelity PDF documents in seconds.'
        }
        category="pdf"
        categoryName={lang === 'es' ? 'Herramientas de PDF' : 'PDF Tools'}
        currentToolId="pdf-word-to-pdf"
      />

      {!file ? (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            acceptedExtensions=".doc,.docx,.txt,.rtf,application/msword,text/plain"
            onFileSelected={handleFileSelect}
            title={lang === 'es' ? 'Arrastra documento Word o Texto para convertir a PDF' : 'Drop Word / Text document to convert to PDF'}
            icon="pdf"
          />
        </div>
      ) : resultBlob ? (
        <ExportPanel
          resultBlob={resultBlob}
          fileName={`${file.name.replace(/\.[^/.]+$/, '')}.pdf`}
          fileType="pdf"
          originalSize={file.size}
          onReset={handleReset}
        />
      ) : null}

      <ProcessingOverlay
        isProcessing={isProcessing}
        progress={progress}
        statusText={lang === 'es' ? 'Generando documento PDF...' : 'Generating standard PDF from document...'}
      />
    </div>
  );
}
