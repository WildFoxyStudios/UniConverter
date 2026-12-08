'use client';

import React, { useState } from 'react';
import { Table, Download, FileSpreadsheet, RotateCcw } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { useI18n } from '@/lib/i18n/context';
import { notifyFailure } from '@/lib/ui/notify';

export default function PdfToExcelPage() {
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
      const buffer = await selectedFile.arrayBuffer();
      const pdfjs = await import('pdfjs-dist');
      pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

      const loadingTask = pdfjs.getDocument({ data: new Uint8Array(buffer) });
      const pdf = await loadingTask.promise;
      const numPages = pdf.numPages;

      let csvContent = 'Page,Row,Content\n';

      for (let i = 1; i <= numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();

        let rowIdx = 1;
        textContent.items.forEach((item: any) => {
          const str = item.str.replace(/"/g, '""').trim();
          if (str) {
            csvContent += `"${i}","${rowIdx++}","${str}"\n`;
          }
        });

        setProgress(20 + Math.round((i / numPages) * 75));
      }

      const blob = new Blob(['\ufeff', csvContent], { type: 'text/csv;charset=utf-8' });
      setResultBlob(blob);
      setProgress(100);
    } catch (err: unknown) {
      notifyFailure('No se pudo convertir el PDF a Excel.', 'Could not convert the PDF to Excel.', err);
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
        title={lang === 'es' ? 'Convertir PDF a Excel' : 'PDF to Excel Converter'}
        description={
          lang === 'es'
            ? 'Extrae tablas y filas de documentos PDF a hojas de cálculo estándar de Microsoft Excel / CSV.'
            : 'Extract tables and rows from PDF documents into standard Microsoft Excel / CSV spreadsheets.'
        }
        category="pdf"
        categoryName={lang === 'es' ? 'Herramientas de PDF' : 'PDF Tools'}
        currentToolId="pdf-pdf-to-excel"
      />

      {!file ? (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            acceptedExtensions="application/pdf,.pdf"
            onFileSelected={handleFileSelect}
            title={lang === 'es' ? 'Arrastra PDF para convertir a Excel (.csv)' : 'Drop PDF to convert to Excel spreadsheet (.csv / .xls)'}
            icon="pdf"
          />
        </div>
      ) : resultBlob ? (
        <ExportPanel
          resultBlob={resultBlob}
          fileName={`${file.name.replace(/\.[^/.]+$/, '')}.csv`}
          fileType="file"
          originalSize={file.size}
          onReset={handleReset}
        />
      ) : null}

      <ProcessingOverlay
        isProcessing={isProcessing}
        progress={progress}
        statusText={lang === 'es' ? 'Extrayendo datos de tabla a hoja de cálculo...' : 'Extracting tabular data to Excel sheet...'}
      />
    </div>
  );
}
