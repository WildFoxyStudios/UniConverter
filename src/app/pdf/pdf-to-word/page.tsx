'use client';

import React, { useState } from 'react';
import { FileText, Download, RotateCcw } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { useI18n } from '@/lib/i18n/context';
import { notifyFailure } from '@/lib/ui/notify';

export default function PdfToWordPage() {
  const [file, setFile] = useState<File | null>(null);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const { lang } = useI18n();

  const handleFileSelect = async (selectedFile: File) => {
    setFile(selectedFile);
    setIsProcessing(true);
    setProgress(15);

    try {
      const buffer = await selectedFile.arrayBuffer();
      const pdfjs = await import('pdfjs-dist');
      pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

      const loadingTask = pdfjs.getDocument({ data: new Uint8Array(buffer) });
      const pdf = await loadingTask.promise;
      const numPages = pdf.numPages;

      let htmlDoc = `
        <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
        <head><meta charset='utf-8'><title>${selectedFile.name}</title>
        <style>
          body { font-family: 'Calibri', 'Arial', sans-serif; font-size: 11pt; line-height: 1.6; color: #222; }
          h2 { color: #2b579a; border-bottom: 1px solid #ddd; padding-bottom: 4px; margin-top: 24px; font-size: 14pt; }
          p { margin-bottom: 12px; }
          .page-break { page-break-after: always; }
        </style>
        </head><body>
      `;

      for (let i = 1; i <= numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items
          .map((item: any) => item.str)
          .join(' ');

        htmlDoc += `<h2>Page ${i}</h2><p>${pageText.replace(/\n/g, '<br/>')}</p>`;
        if (i < numPages) htmlDoc += `<div class="page-break"></div>`;

        setProgress(15 + Math.round((i / numPages) * 70));
      }

      htmlDoc += `</body></html>`;

      const blob = new Blob(['\ufeff', htmlDoc], {
        type: 'application/msword;charset=utf-8',
      });
      setResultBlob(blob);
      setProgress(100);
    } catch (err: unknown) {
      notifyFailure('No se pudo convertir el PDF a Word.', 'Could not convert the PDF to Word.', err);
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
        title={lang === 'es' ? 'Convertir PDF a Word' : 'PDF to Word Converter'}
        description={
          lang === 'es'
            ? 'Convierte tu documento PDF en un archivo editable de Microsoft Word (.doc) preservando texto y diseño.'
            : 'Convert your PDF document into an editable Microsoft Word (.doc) document preserving layout and text.'
        }
        category="pdf"
        categoryName={lang === 'es' ? 'Herramientas de PDF' : 'PDF Tools'}
        currentToolId="pdf-pdf-to-word"
      />

      {!file ? (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            acceptedExtensions="application/pdf,.pdf"
            onFileSelected={handleFileSelect}
            title={lang === 'es' ? 'Arrastra el PDF para convertir a Word' : 'Drop PDF to convert to editable Word (.doc)'}
            icon="pdf"
          />
        </div>
      ) : resultBlob ? (
        <ExportPanel
          resultBlob={resultBlob}
          fileName={`${file.name.replace(/\.[^/.]+$/, '')}.doc`}
          fileType="file"
          originalSize={file.size}
          onReset={handleReset}
        />
      ) : null}

      <ProcessingOverlay
        isProcessing={isProcessing}
        progress={progress}
        statusText={lang === 'es' ? 'Convirtiendo PDF a Word editable...' : 'Converting PDF to editable Word document...'}
      />
    </div>
  );
}
