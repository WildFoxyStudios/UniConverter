'use client';

import { useI18n } from '@/lib/i18n/context';
import React, { useState, useRef } from 'react';
import { FilePlus, Plus, Trash2, ArrowUp, ArrowDown, FileText, RotateCcw } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { mergePdfs } from '@/lib/pdf/pdf-engine';
import { formatFileSize } from '@/lib/audio/audio-engine';
import { notifyFailure, notifyHint } from '@/lib/ui/notify';

interface PdfFileItem {
  id: string;
  file: File;
}

export default function PdfMergePage() {
  const { lang } = useI18n();
  const L = (es: string, en: string) => (lang === 'es' ? es : en);
  const [pdfFiles, setPdfFiles] = useState<PdfFileItem[]>([]);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFilesAdded = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const incoming = Array.from(e.target.files).map((f) => ({
      id: Math.random().toString(36).substring(7),
      file: f,
    }));
    setPdfFiles((prev) => [...prev, ...incoming]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const movePdf = (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= pdfFiles.length) return;
    const copy = [...pdfFiles];
    const item = copy.splice(index, 1)[0];
    copy.splice(targetIdx, 0, item);
    setPdfFiles(copy);
  };

  const removePdf = (index: number) => {
    setPdfFiles(pdfFiles.filter((_, i) => i !== index));
  };

  const handleMerge = async () => {
    if (pdfFiles.length < 2) {
      notifyHint('Selecciona al menos 2 PDF para unirlos.', 'Select at least 2 PDFs to merge.');
      return;
    }
    setIsProcessing(true);

    try {
      const arrayBuffers = await Promise.all(pdfFiles.map((p) => p.file.arrayBuffer()));
      const mergedBytes = await mergePdfs(arrayBuffers);
      const blob = new Blob([mergedBytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' });
      setResultBlob(blob);
    } catch (err: unknown) {
      notifyFailure('No se pudieron unir los PDF.', 'Could not merge the PDFs.', err);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title="Unir Archivos PDF"
        description="Combina dos o más documentos PDF en un único archivo organizado con orden personalizado."
        category="pdf"
        categoryName="Herramientas de PDF"
        currentToolId="pdf-merge"
      />

      <ProcessingOverlay isProcessing={isProcessing} progress={75} statusText={L('Combinando páginas de los documentos PDF...', 'Merging PDF pages...')} />

      {resultBlob ? (
        <ExportPanel
          resultBlob={resultBlob}
          fileName="documentos_unidos.pdf"
          fileType="pdf"
          originalSize={pdfFiles.reduce((acc, p) => acc + p.file.size, 0)}
          onReset={() => {
            setPdfFiles([]);
            setResultBlob(null);
          }}
          suggestedTools={['pdf-split', 'pdf-rotate', 'pdf-watermark', 'pdf-page-numbers']}
        />
      ) : (
        <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-zinc-800 shadow-2xl space-y-6">
          <input
            type="file"
            multiple
            ref={fileInputRef}
            onChange={handleFilesAdded}
            accept="application/pdf,.pdf"
            className="hidden"
          />

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-4 border-b border-zinc-800">
            <div>
              <h3 className="font-bold text-white text-base">{L(`Documentos para unir (${pdfFiles.length})`, `Files to merge (${pdfFiles.length})`)}</h3>
              <p className="text-xs text-zinc-400">{L('Reordena los archivos usando las flechas según el orden deseado', 'Use the arrows to set the order')}</p>
            </div>

            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs flex items-center gap-2 cursor-pointer shadow-md"
            >
              <Plus className="w-4 h-4" />
              {L('Añadir más PDFs', 'Add PDFs')}
            </button>
          </div>

          {pdfFiles.length === 0 ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="py-16 border-2 border-dashed border-zinc-800 hover:border-rose-500/50 rounded-2xl flex flex-col items-center justify-center cursor-pointer transition-colors"
            >
              <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400 mb-3">
                <FilePlus className="w-6 h-6" />
              </div>
              <p className="font-bold text-white text-sm mb-1">{L('Arrastra o haz clic para seleccionar tus archivos PDF', 'Drop or click to choose PDF files')}</p>
              <p className="text-xs text-zinc-500">{L('Selecciona 2 o más archivos para unirlos en un instante', 'Choose two or more files to merge them')}</p>
            </div>
          ) : (
            <div className="space-y-2">
              {pdfFiles.map((p, idx) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between p-3.5 rounded-xl bg-zinc-900/80 border border-zinc-800 hover:border-zinc-700 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-lg bg-zinc-800 text-zinc-400 text-xs font-mono font-bold flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <div className="w-8 h-8 rounded-lg bg-rose-500/10 flex items-center justify-center text-rose-400">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-zinc-200 truncate max-w-xs sm:max-w-md">
                        {p.file.name}
                      </h4>
                      <p className="text-xs text-zinc-400 font-mono">{formatFileSize(p.file.size)}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => movePdf(idx, 'up')}
                      disabled={idx === 0}
                      className="p-1.5 rounded-lg text-zinc-400 hover:text-white disabled:opacity-20 transition-colors"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => movePdf(idx, 'down')}
                      disabled={idx === pdfFiles.length - 1}
                      className="p-1.5 rounded-lg text-zinc-400 hover:text-white disabled:opacity-20 transition-colors"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => removePdf(idx)}
                      className="p-1.5 rounded-lg text-red-400 hover:text-red-300 transition-colors ml-2"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {pdfFiles.length > 0 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
              <button
                onClick={() => setPdfFiles([])}
                className="w-full sm:w-auto px-5 py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-800 text-sm font-medium transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                {L('Vaciar Lista', 'Clear list')}
              </button>

              <button
                onClick={handleMerge}
                className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <FilePlus className="w-4 h-4" />
                {L(`Unir ${pdfFiles.length} Archivos PDF`, `Merge ${pdfFiles.length} PDFs`)}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
