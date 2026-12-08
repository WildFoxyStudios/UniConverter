'use client';

import React, { useState } from 'react';
import { Stamp, FileText, RotateCcw } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { watermarkPdf } from '@/lib/pdf/pdf-engine';
import { notifyFailure } from '@/lib/ui/notify';

export default function PdfWatermarkPage() {
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState<string>('CONFIDENCIAL');
  const [opacity, setOpacity] = useState<number>(0.25);
  const [fontSize, setFontSize] = useState<number>(54);

  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);

  const handleFileSelect = (selectedFile: File) => {
    setFile(selectedFile);
  };

  const handleWatermark = async () => {
    if (!file) return;
    setIsProcessing(true);

    try {
      const buffer = await file.arrayBuffer();
      const stamped = await watermarkPdf(buffer, text, {
        opacity,
        fontSize,
      });
      const blob = new Blob([stamped as Uint8Array<ArrayBuffer>], { type: 'application/pdf' });
      setResultBlob(blob);
    } catch (err: unknown) {
      notifyFailure('No se pudo añadir la marca de agua.', 'Could not add the watermark.', err);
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
        title="Marca de Agua en PDF"
        description="Añade sellos de seguridad diagonal 'CONFIDENCIAL', 'BORRADOR' o marcas con tu nombre con opacidad y tamaño ajustables."
        category="pdf"
        categoryName="Herramientas de PDF"
        currentToolId="pdf-watermark"
      />

      <ProcessingOverlay isProcessing={isProcessing} progress={70} statusText="Estampando marca de agua en páginas..." />

      {resultBlob && file ? (
        <ExportPanel
          resultBlob={resultBlob}
          fileName={`watermark_${file.name}`}
          fileType="pdf"
          originalSize={file.size}
          onReset={handleReset}
          suggestedTools={['pdf-page-numbers', 'pdf-protect']}
        />
      ) : !file ? (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            onFileSelected={handleFileSelect}
            acceptedExtensions="application/pdf,.pdf"
            title={{ es: 'Selecciona o arrastra el documento PDF', en: 'Choose or drop the PDF' }}
            subtitle={{ es: 'Estampa sellos de texto diagonal en todas las páginas', en: 'Stamp diagonal text on every page' }}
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

          {/* Watermark Card Preview */}
          <div className="py-12 bg-zinc-950/90 rounded-2xl border border-zinc-850 flex flex-col items-center justify-center relative overflow-hidden">
            <div className="w-48 h-64 rounded-xl bg-white/5 border border-zinc-700/60 relative flex items-center justify-center shadow-2xl p-4">
              <div
                style={{
                  opacity,
                  fontSize: `${Math.round(fontSize * 0.45)}px`,
                  transform: 'rotate(-45deg)',
                }}
                className="font-extrabold text-red-500 tracking-wider text-center select-none uppercase pointer-events-none"
              >
                {text || 'TEXTO'}
              </div>
            </div>
          </div>

          {/* Quick preset chips */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-zinc-500">Sugerencias:</span>
            {['CONFIDENCIAL', 'BORRADOR', 'NO COPIAR', 'ORIGINAL', 'MUESTRA'].map((chip) => (
              <button
                key={chip}
                onClick={() => setText(chip)}
                className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-xs border border-zinc-800 cursor-pointer"
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 bg-zinc-950/80 rounded-2xl border border-zinc-850">
            <div>
              <label className="text-xs text-zinc-400 block mb-1">Texto de la marca de agua:</label>
              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-sm font-semibold text-white focus:outline-none focus:border-rose-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-zinc-400 mb-1">
                <span>Opacidad:</span>
                <span className="font-mono text-rose-400">{Math.round(opacity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.05}
                max={0.8}
                step={0.05}
                value={opacity}
                onChange={(e) => setOpacity(parseFloat(e.target.value))}
                className="w-full h-2 bg-zinc-800 rounded-lg cursor-pointer accent-rose-500 mt-2"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-zinc-400 mb-1">
                <span>Tamaño:</span>
                <span className="font-mono text-rose-400">{fontSize}px</span>
              </div>
              <input
                type="range"
                min={24}
                max={90}
                step={2}
                value={fontSize}
                onChange={(e) => setFontSize(parseInt(e.target.value, 10))}
                className="w-full h-2 bg-zinc-800 rounded-lg cursor-pointer accent-rose-500 mt-2"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              onClick={handleWatermark}
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-lg flex items-center justify-center gap-2 cursor-pointer"
            >
              <Stamp className="w-4 h-4" />
              Estampar Marca de Agua y Guardar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
