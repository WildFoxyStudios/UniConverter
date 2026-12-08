'use client';

import React, { useState } from 'react';
import { LayoutGrid, Trash2, ArrowLeft, ArrowRight, FileText, RotateCcw } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { organizePdf } from '@/lib/pdf/pdf-engine';
import { PDFDocument } from 'pdf-lib';
import { notifyFailure, notifyHint } from '@/lib/ui/notify';

export default function PdfOrganizePage() {
  const [file, setFile] = useState<File | null>(null);
  const [pageOrder, setPageOrder] = useState<number[]>([]); // 0-based page indices
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);

  const handleFileSelect = async (selectedFile: File) => {
    setFile(selectedFile);
    setIsProcessing(true);

    try {
      const buffer = await selectedFile.arrayBuffer();
      const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
      const total = doc.getPageCount();
      const indices = Array.from({ length: total }, (_, i) => i);
      setPageOrder(indices);
    } catch (err: unknown) {
      notifyFailure('No se pudo abrir el PDF.', 'Could not open the PDF.', err);
    } finally {
      setIsProcessing(false);
    }
  };

  const movePage = (index: number, direction: 'left' | 'right') => {
    const targetIdx = direction === 'left' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= pageOrder.length) return;
    const copy = [...pageOrder];
    const item = copy.splice(index, 1)[0];
    copy.splice(targetIdx, 0, item);
    setPageOrder(copy);
  };

  const removePage = (index: number) => {
    if (pageOrder.length <= 1) {
      notifyHint('El documento debe tener al menos una página.', 'The document needs at least one page.');
      return;
    }
    setPageOrder(pageOrder.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    if (!file || pageOrder.length === 0) return;
    setIsProcessing(true);

    try {
      const buffer = await file.arrayBuffer();
      const organizedBytes = await organizePdf(buffer, pageOrder);
      const blob = new Blob([organizedBytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' });
      setResultBlob(blob);
    } catch (err: unknown) {
      notifyFailure('No se pudo reorganizar el PDF.', 'Could not reorder the PDF.', err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setPageOrder([]);
    setResultBlob(null);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title="Organizar y Reordenar Páginas de PDF"
        description="Reordena páginas de tu documento arrastrándolas o elimina hojas innecesarias con un clic."
        category="pdf"
        categoryName="Herramientas de PDF"
        currentToolId="pdf-organize"
      />

      <ProcessingOverlay isProcessing={isProcessing} progress={75} statusText="Reensamblando páginas en el nuevo orden..." />

      {resultBlob && file ? (
        <ExportPanel
          resultBlob={resultBlob}
          fileName={`organizado_${file.name}`}
          fileType="pdf"
          originalSize={file.size}
          onReset={handleReset}
          suggestedTools={['pdf-page-numbers', 'pdf-watermark']}
        />
      ) : !file ? (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            onFileSelected={handleFileSelect}
            acceptedExtensions="application/pdf,.pdf"
            title={{ es: 'Selecciona o arrastra el documento PDF para organizar', en: 'Choose or drop the PDF to organize' }}
            subtitle={{ es: 'Elimina páginas no deseadas o cambia el orden de las hojas', en: 'Delete pages or change their order' }}
            icon="pdf"
          />
        </div>
      ) : (
        <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-zinc-800 shadow-2xl space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
            <div>
              <h3 className="font-bold text-white text-base">Páginas del documento ({pageOrder.length})</h3>
              <p className="text-xs text-zinc-400">Reorganiza las hojas con los botones de flecha o elimina las que no necesites</p>
            </div>
            <button
              onClick={handleReset}
              className="text-xs text-zinc-400 hover:text-white px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Cambiar
            </button>
          </div>

          {/* Grid of Pages */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {pageOrder.map((pageIdx, currentPosition) => (
              <div
                key={currentPosition}
                className="rounded-2xl p-4 bg-zinc-900/80 border border-zinc-800 flex flex-col items-center justify-between shadow-md"
              >
                <div className="w-full h-32 rounded-xl bg-zinc-950 border border-zinc-800/80 flex flex-col items-center justify-center text-rose-400 mb-3">
                  <FileText className="w-8 h-8 mb-1" />
                  <span className="text-[10px] text-zinc-500 font-mono">Original: #{pageIdx + 1}</span>
                </div>

                <div className="text-xs font-bold text-zinc-200 mb-2">
                  Página {currentPosition + 1}
                </div>

                <div className="flex items-center gap-1 w-full justify-between pt-2 border-t border-zinc-800/80">
                  <button
                    onClick={() => movePage(currentPosition, 'left')}
                    disabled={currentPosition === 0}
                    className="p-1 rounded-md bg-zinc-800 text-zinc-300 hover:text-white disabled:opacity-20 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => removePage(currentPosition)}
                    className="p-1 rounded-md bg-zinc-800 text-red-400 hover:text-red-300 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => movePage(currentPosition, 'right')}
                    disabled={currentPosition === pageOrder.length - 1}
                    className="p-1 rounded-md bg-zinc-800 text-zinc-300 hover:text-white disabled:opacity-20 cursor-pointer"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end pt-2">
            <button
              onClick={handleSave}
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-lg flex items-center justify-center gap-2 cursor-pointer"
            >
              <LayoutGrid className="w-4 h-4" />
              Guardar PDF Reorganizado
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
