'use client';

import React, { useState } from 'react';
import { Split, FileText, RotateCcw, Archive } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { splitPdf, parsePageRanges } from '@/lib/pdf/pdf-engine';
import { PDFDocument } from 'pdf-lib';
import JSZip from 'jszip';
import { notifyFailure } from '@/lib/ui/notify';

export default function PdfSplitPage() {
  const [file, setFile] = useState<File | null>(null);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [rangeInput, setRangeInput] = useState<string>('1');
  const [mode, setMode] = useState<'range' | 'all'>('range');

  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const [outputFileName, setOutputFileName] = useState<string>('');

  const handleFileSelect = async (selectedFile: File) => {
    setFile(selectedFile);
    setIsProcessing(true);

    try {
      const buffer = await selectedFile.arrayBuffer();
      const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
      const count = doc.getPageCount();
      setTotalPages(count);
      setRangeInput(`1-${Math.min(count, 3)}`);
    } catch (err: unknown) {
      notifyFailure('No se pudo abrir el PDF.', 'Could not open the PDF.', err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSplit = async () => {
    if (!file) return;
    setIsProcessing(true);

    try {
      const buffer = await file.arrayBuffer();

      if (mode === 'range') {
        const splitBytes = await splitPdf(buffer, rangeInput);
        const blob = new Blob([splitBytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' });
        setOutputFileName(`paginas_${rangeInput.replace(/\s+/g, '')}_${file.name}`);
        setResultBlob(blob);
      } else {
        // Split each page into separate file and package into ZIP
        const zip = new JSZip();
        const srcDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });

        for (let i = 0; i < totalPages; i++) {
          const singleDoc = await PDFDocument.create();
          const [copiedPage] = await singleDoc.copyPages(srcDoc, [i]);
          singleDoc.addPage(copiedPage);
          const singleBytes = await singleDoc.save();
          zip.file(`pagina_${i + 1}.pdf`, singleBytes);
        }

        const zipBlob = await zip.generateAsync({ type: 'blob' });
        setOutputFileName(`paginas_separadas_${file.name.replace(/\.[^/.]+$/, '')}.zip`);
        setResultBlob(zipBlob);
      }
    } catch (err: unknown) {
      notifyFailure('No se pudo dividir el PDF.', 'Could not split the PDF.', err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setTotalPages(0);
    setResultBlob(null);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title="Dividir Archivo PDF"
        description="Extrae páginas específicas (ej: 1-3, 5) o separa todas las páginas de tu documento en un archivo ZIP."
        category="pdf"
        categoryName="Herramientas de PDF"
        currentToolId="pdf-split"
      />

      <ProcessingOverlay isProcessing={isProcessing} progress={65} statusText="Extrayendo páginas y empaquetando PDF..." />

      {resultBlob && file ? (
        <ExportPanel
          resultBlob={resultBlob}
          fileName={outputFileName}
          fileType={outputFileName.endsWith('.zip') ? 'archive' : 'pdf'}
          originalSize={file.size}
          onReset={handleReset}
          suggestedTools={['pdf-merge', 'pdf-rotate', 'pdf-watermark']}
        />
      ) : !file ? (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            onFileSelected={handleFileSelect}
            acceptedExtensions="application/pdf,.pdf"
            title={{ es: 'Selecciona o arrastra el PDF para dividir', en: 'Choose or drop the PDF to split' }}
            subtitle={{ es: 'Extrae páginas sueltas o crea un archivo ZIP con cada página', en: 'Extract single pages or get a ZIP with every page' }}
            icon="pdf"
          />
        </div>
      ) : (
        <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-zinc-800 shadow-2xl space-y-6">
          <div className="p-4 bg-zinc-950/80 rounded-2xl border border-zinc-850 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-400 flex items-center justify-center font-bold">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-white text-sm truncate max-w-xs sm:max-w-md">{file.name}</h3>
                <p className="text-xs text-zinc-400">Total de páginas: <span className="font-mono text-rose-400 font-bold">{totalPages}</span></p>
              </div>
            </div>
            <button
              onClick={handleReset}
              className="text-xs text-zinc-400 hover:text-white px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 cursor-pointer"
            >
              Cambiar
            </button>
          </div>

          {/* Mode Selector */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              onClick={() => setMode('range')}
              className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                mode === 'range'
                  ? 'bg-rose-600/15 border-rose-500 text-white'
                  : 'bg-zinc-900/60 border-zinc-800 text-zinc-400 hover:text-white'
              }`}
            >
              <h4 className="font-bold text-sm mb-1 flex items-center gap-2">
                <Split className="w-4 h-4 text-rose-400" />
                Extraer Rango de Páginas
              </h4>
              <p className="text-xs text-zinc-400">Extrae sólo las páginas seleccionadas a un nuevo documento PDF.</p>
            </button>

            <button
              onClick={() => setMode('all')}
              className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                mode === 'all'
                  ? 'bg-rose-600/15 border-rose-500 text-white'
                  : 'bg-zinc-900/60 border-zinc-800 text-zinc-400 hover:text-white'
              }`}
            >
              <h4 className="font-bold text-sm mb-1 flex items-center gap-2">
                <Archive className="w-4 h-4 text-blue-400" />
                Separar Todas en ZIP
              </h4>
              <p className="text-xs text-zinc-400">Guarda cada una de las {totalPages} páginas como un PDF individual dentro de un ZIP.</p>
            </button>
          </div>

          {mode === 'range' && (
            <div className="p-4 bg-zinc-950/80 rounded-2xl border border-zinc-850">
              <label className="text-xs text-zinc-400 block mb-2 font-semibold">
                Introduce las páginas a extraer (ej: 1-3, 5, 7):
              </label>
              <input
                type="text"
                value={rangeInput}
                onChange={(e) => setRangeInput(e.target.value)}
                placeholder="ej: 1-2, 4, 6-8"
                className="w-full px-4 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-sm font-mono text-white focus:outline-none focus:border-rose-500"
              />
              <p className="text-[11px] text-zinc-500 mt-2">
                Páginas detectadas:{' '}
                <span className="font-mono text-rose-400 font-semibold">
                  {parsePageRanges(rangeInput, totalPages).map((i) => i + 1).join(', ') || 'Ninguna'}
                </span>
              </p>
            </div>
          )}

          <div className="flex justify-end pt-2">
            <button
              onClick={handleSplit}
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-lg flex items-center justify-center gap-2 cursor-pointer"
            >
              <Split className="w-4 h-4" />
              Dividir y Descargar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
