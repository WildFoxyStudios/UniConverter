'use client';

import React, { useState } from 'react';
import { Image, Download, RotateCcw, Archive } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import JSZip from 'jszip';
import { useI18n } from '@/lib/i18n/context';
import { notifyFailure } from '@/lib/ui/notify';

interface RenderedPageItem {
  pageNumber: number;
  dataUrl: string;
  blob: Blob;
}

export default function PdfToImgPage() {
  const [file, setFile] = useState<File | null>(null);
  const [format, setFormat] = useState<'png' | 'jpeg'>('png');
  const [pages, setPages] = useState<RenderedPageItem[]>([]);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [resultZipBlob, setResultZipBlob] = useState<Blob | null>(null);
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

      const renderedPages: RenderedPageItem[] = [];

      for (let i = 1; i <= numPages; i++) {
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale: 1.5 });

        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext('2d');

        if (ctx) {
          if (format === 'jpeg') {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }
          await (page.render({ canvasContext: ctx, viewport } as any) as any).promise;

          const mime = format === 'jpeg' ? 'image/jpeg' : 'image/png';
          const blob: Blob = await new Promise((res) => canvas.toBlob((b) => res(b!), mime, 0.95));
          const dataUrl = canvas.toDataURL(mime);

          renderedPages.push({
            pageNumber: i,
            dataUrl,
            blob,
          });
        }
        setProgress(15 + Math.round((i / numPages) * 75));
      }

      setPages(renderedPages);
    } catch (err: unknown) {
      notifyFailure('No se pudieron renderizar las páginas.', 'Could not render the PDF pages.', err);
    } finally {
      setIsProcessing(false);
      setProgress(0);
    }
  };

  const handleDownloadAllZip = async () => {
    if (pages.length === 0 || !file) return;
    setIsProcessing(true);
    setProgress(50);

    try {
      const zip = new JSZip();
      pages.forEach((p) => {
        zip.file(`pagina_${p.pageNumber}.${format}`, p.blob);
      });
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      setResultZipBlob(zipBlob);
    } catch (err: unknown) {
      notifyFailure('No se pudo crear el ZIP.', 'Could not create the ZIP file.', err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setPages([]);
    setResultZipBlob(null);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title={lang === 'es' ? 'PDF a Imágenes (JPG / PNG)' : 'PDF to Images (JPG / PNG)'}
        description={
          lang === 'es'
            ? 'Convierte cada página de tu documento PDF en una imagen nítida descargable individualmente o en ZIP.'
            : 'Convert each page of your PDF into high-resolution JPG or PNG images downloadable individually or as a ZIP.'
        }
        category="pdf"
        categoryName={lang === 'es' ? 'Herramientas de PDF' : 'PDF Tools'}
        currentToolId="pdf-pdf-to-img"
      />

      <ProcessingOverlay isProcessing={isProcessing} progress={progress} statusText="Rendering pages to high-resolution images..." />

      {resultZipBlob && file ? (
        <ExportPanel
          resultBlob={resultZipBlob}
          fileName={`imagenes_${file.name.replace(/\.[^/.]+$/, '')}.zip`}
          fileType="archive"
          originalSize={file.size}
          onReset={handleReset}
          suggestedTools={['pdf-merge', 'pdf-split']}
        />
      ) : !file ? (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            onFileSelected={handleFileSelect}
            acceptedExtensions="application/pdf,.pdf"
            title={lang === 'es' ? 'Selecciona o arrastra el PDF para convertir a imágenes' : 'Select or drop PDF to convert to images'}
            subtitle={lang === 'es' ? 'Extrae todas las páginas como JPG o PNG' : 'Extract all pages as JPG or PNG images'}
            icon="pdf"
          />
        </div>
      ) : (
        <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-zinc-800 shadow-2xl space-y-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-4 border-b border-zinc-800">
            <div>
              <h3 className="font-bold text-white text-base">
                {lang === 'es' ? `Páginas renderizadas (${pages.length})` : `Rendered Pages (${pages.length})`}
              </h3>
              <p className="text-xs text-zinc-400">
                {file.name}
              </p>
            </div>

            <button
              onClick={handleDownloadAllZip}
              className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md flex items-center gap-2 cursor-pointer"
            >
              <Archive className="w-4 h-4" />
              {lang === 'es' ? 'Descargar Todas en ZIP' : 'Download All as ZIP'}
            </button>
          </div>

          {/* Grid of Rendered Pages */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 max-h-[500px] overflow-y-auto pr-1">
            {pages.map((p) => (
              <div
                key={p.pageNumber}
                className="rounded-2xl bg-zinc-900 border border-zinc-800 p-2 flex flex-col items-center shadow-md"
              >
                <div className="w-full h-40 rounded-xl overflow-hidden bg-black mb-2 flex items-center justify-center">
                  <img src={p.dataUrl} alt={`Página ${p.pageNumber}`} className="h-full w-auto object-contain" />
                </div>
                <div className="flex items-center justify-between w-full px-2 pt-1 text-xs">
                  <span className="font-mono text-zinc-400">Pág. {p.pageNumber}</span>
                  <a
                    href={p.dataUrl}
                    download={`pagina_${p.pageNumber}.${format}`}
                    className="p-1 rounded-md bg-zinc-800 text-zinc-300 hover:text-white"
                    title="Descargar esta página"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-between items-center pt-2">
            <button
              onClick={handleReset}
              className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-800 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {lang === 'es' ? 'Cambiar PDF' : 'Change PDF'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
