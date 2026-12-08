'use client';

import React, { useState } from 'react';
import { Table, Download, RotateCcw } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { useI18n } from '@/lib/i18n/context';
import { notifyFailure } from '@/lib/ui/notify';

export default function ExcelToPdfPage() {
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
      const text = await selectedFile.text();
      const rawRows = text.split(/\r?\n/).filter((r) => r.trim().length > 0);
      const rows = rawRows.map((r) => r.split(',').map((c) => c.replace(/^"|"$/g, '').trim()));

      setProgress(50);
      const pdfDoc = await PDFDocument.create();
      const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

      const margin = 40;
      const width = 841.89; // A4 Landscape for tables
      const height = 595.28;
      const fontSize = 9;
      const rowHeight = 22;

      const numCols = Math.max(1, Math.min(8, rows[0]?.length || 1));
      const colWidth = (width - margin * 2) / numCols;

      const rowsPerPage = Math.floor((height - margin * 2 - 50) / rowHeight);
      const totalPages = Math.max(1, Math.ceil(rows.length / rowsPerPage));

      for (let p = 0; p < totalPages; p++) {
        const page = pdfDoc.addPage([width, height]);
        let y = height - margin;

        if (p === 0) {
          page.drawText(`Spreadsheet: ${selectedFile.name}`, {
            x: margin,
            y,
            size: 14,
            font: fontBold,
            color: rgb(0.1, 0.1, 0.1),
          });
          y -= 30;
        }

        const pageRows = rows.slice(p * rowsPerPage, (p + 1) * rowsPerPage);

        pageRows.forEach((row, rowIdx) => {
          const isHeader = p === 0 && rowIdx === 0;

          if (isHeader) {
            page.drawRectangle({
              x: margin,
              y: y - rowHeight + 6,
              width: width - margin * 2,
              height: rowHeight,
              color: rgb(0.9, 0.93, 0.98),
            });
          } else if (rowIdx % 2 === 1) {
            page.drawRectangle({
              x: margin,
              y: y - rowHeight + 6,
              width: width - margin * 2,
              height: rowHeight,
              color: rgb(0.98, 0.98, 0.98),
            });
          }

          row.slice(0, numCols).forEach((cell, colIdx) => {
            const truncated = cell.length > 28 ? cell.substring(0, 26) + '...' : cell;
            page.drawText(truncated, {
              x: margin + colIdx * colWidth + 6,
              y: y - 8,
              size: fontSize,
              font: isHeader ? fontBold : font,
              color: isHeader ? rgb(0.1, 0.2, 0.4) : rgb(0.2, 0.2, 0.2),
            });
          });

          y -= rowHeight;
        });

        page.drawText(`Page ${p + 1} of ${totalPages}`, {
          x: width - margin - 50,
          y: margin / 2,
          size: 8,
          font,
          color: rgb(0.5, 0.5, 0.5),
        });
      }

      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes as unknown as Uint8Array<ArrayBuffer>], { type: 'application/pdf' });
      setResultBlob(blob);
      setProgress(100);
    } catch (err: unknown) {
      notifyFailure('No se pudo convertir la hoja de cálculo a PDF.', 'Could not convert the spreadsheet to PDF.', err);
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
        title={lang === 'es' ? 'Convertir Excel a PDF' : 'Excel to PDF Converter'}
        description={
          lang === 'es'
            ? 'Convierte tablas de Excel y CSV en documentos PDF apaisados con diseño limpio.'
            : 'Convert Excel and CSV spreadsheets into formatted landscape PDF documents with clean tables.'
        }
        category="pdf"
        categoryName={lang === 'es' ? 'Herramientas de PDF' : 'PDF Tools'}
        currentToolId="pdf-excel-to-pdf"
      />

      {!file ? (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            acceptedExtensions=".csv,.xls,.xlsx,text/csv,application/vnd.ms-excel"
            onFileSelected={handleFileSelect}
            title={lang === 'es' ? 'Arrastra archivo CSV o Excel para convertir a PDF' : 'Drop CSV / Excel file to convert to PDF table'}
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
        statusText={lang === 'es' ? 'Generando documento PDF apaisado...' : 'Rendering spreadsheet as PDF table...'}
      />
    </div>
  );
}
