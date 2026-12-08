'use client';

import React, { useState } from 'react';
import { Hash, FileText, RotateCcw } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { addPageNumbers } from '@/lib/pdf/pdf-engine';
import { notifyFailure } from '@/lib/ui/notify';

export default function PdfPageNumbersPage() {
  const [file, setFile] = useState<File | null>(null);
  const [format, setFormat] = useState<string>('Página {n} de {total}');
  const [position, setPosition] = useState<'bottom-center' | 'bottom-right' | 'top-right'>('bottom-center');
  const [startNumber, setStartNumber] = useState<number>(1);

  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);

  const handleFileSelect = (selectedFile: File) => {
    setFile(selectedFile);
  };

  const handleAddNumbers = async () => {
    if (!file) return;
    setIsProcessing(true);

    try {
      const buffer = await file.arrayBuffer();
      const numberedBytes = await addPageNumbers(buffer, {
        format,
        position,
        startNumber,
      });
      const blob = new Blob([numberedBytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' });
      setResultBlob(blob);
    } catch (err: unknown) {
      notifyFailure('No se pudieron numerar las páginas.', 'Could not add page numbers.', err);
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
        title="Añadir Números de Página a PDF"
        description="Numera automáticamente cada hoja de tu documento ('Página X de Y') en la esquina o centro."
        category="pdf"
        categoryName="Herramientas de PDF"
        currentToolId="pdf-page-numbers"
      />

      <ProcessingOverlay isProcessing={isProcessing} progress={70} statusText="Calculando hojas e insertando numeración..." />

      {resultBlob && file ? (
        <ExportPanel
          resultBlob={resultBlob}
          fileName={`numerado_${file.name}`}
          fileType="pdf"
          originalSize={file.size}
          onReset={handleReset}
          suggestedTools={['pdf-merge', 'pdf-watermark']}
        />
      ) : !file ? (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            onFileSelected={handleFileSelect}
            acceptedExtensions="application/pdf,.pdf"
            title={{ es: 'Selecciona o arrastra el documento PDF', en: 'Choose or drop the PDF' }}
            subtitle={{ es: 'Agrega encabezados o pies de página con numeración dinámica', en: 'Add headers or footers with automatic page numbers' }}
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
              <h3 className="font-bold text-white text-sm truncate max-w-xs sm:max-w-md">{file.name}</h3>
            </div>
            <button
              onClick={handleReset}
              className="text-xs text-zinc-400 hover:text-white px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800"
            >
              Cambiar
            </button>
          </div>

          {/* Configuration Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 bg-zinc-950/80 rounded-2xl border border-zinc-850">
            <div>
              <label className="text-xs text-zinc-400 block mb-1">Formato de numeración:</label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white focus:outline-none"
              >
                <option value="Página {n} de {total}">Página 1 de 10</option>
                <option value="{n} / {total}">1 / 10</option>
                <option value="Página {n}">Página 1</option>
                <option value="- {n} -">- 1 -</option>
              </select>
            </div>

            <div>
              <label className="text-xs text-zinc-400 block mb-1">Ubicación en la hoja:</label>
              <select
                value={position}
                onChange={(e) => setPosition(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white focus:outline-none"
              >
                <option value="bottom-center">Abajo al Centro (Pie de página)</option>
                <option value="bottom-right">Abajo a la Derecha</option>
                <option value="top-right">Arriba a la Derecha (Encabezado)</option>
              </select>
            </div>

            <div>
              <label className="text-xs text-zinc-400 block mb-1">Iniciar en el número:</label>
              <input
                type="number"
                min={1}
                value={startNumber}
                onChange={(e) => setStartNumber(parseInt(e.target.value, 10) || 1)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-mono text-white focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              onClick={handleAddNumbers}
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-lg flex items-center justify-center gap-2 cursor-pointer"
            >
              <Hash className="w-4 h-4" />
              Numerar y Guardar PDF
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
