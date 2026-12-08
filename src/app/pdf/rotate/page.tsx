'use client';

import React, { useState } from 'react';
import { RotateCw, RotateCcw, FileText, Check } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { rotatePdf } from '@/lib/pdf/pdf-engine';
import { PDFDocument } from 'pdf-lib';
import { notifyFailure } from '@/lib/ui/notify';

export default function PdfRotatePage() {
  const [file, setFile] = useState<File | null>(null);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [rotationAngle, setRotationAngle] = useState<number>(90);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);

  const handleFileSelect = async (selectedFile: File) => {
    setFile(selectedFile);
    setIsProcessing(true);

    try {
      const buffer = await selectedFile.arrayBuffer();
      const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
      setTotalPages(doc.getPageCount());
    } catch (err: unknown) {
      notifyFailure('No se pudo abrir el PDF.', 'Could not open the PDF.', err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRotate = async () => {
    if (!file) return;
    setIsProcessing(true);

    try {
      const buffer = await file.arrayBuffer();
      const rotatedBytes = await rotatePdf(buffer, rotationAngle);
      const blob = new Blob([rotatedBytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' });
      setResultBlob(blob);
    } catch (err: unknown) {
      notifyFailure('No se pudo rotar el PDF.', 'Could not rotate the PDF.', err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setTotalPages(0);
    setResultBlob(null);
    setRotationAngle(90);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title="Rotar Páginas de PDF"
        description="Gira todas las páginas de tu documento PDF a 90°, 180° o 270° de forma permanente."
        category="pdf"
        categoryName="Herramientas de PDF"
        currentToolId="pdf-rotate"
      />

      <ProcessingOverlay isProcessing={isProcessing} progress={70} statusText="Rotando páginas del documento..." />

      {resultBlob && file ? (
        <ExportPanel
          resultBlob={resultBlob}
          fileName={`rotado_${file.name}`}
          fileType="pdf"
          originalSize={file.size}
          onReset={handleReset}
          suggestedTools={['pdf-merge', 'pdf-split', 'pdf-watermark']}
        />
      ) : !file ? (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            onFileSelected={handleFileSelect}
            acceptedExtensions="application/pdf,.pdf"
            title={{ es: 'Selecciona o arrastra el PDF para rotar', en: 'Choose or drop the PDF to rotate' }}
            subtitle={{ es: 'Corrige la orientación de documentos escaneados o apaisados', en: 'Fix the orientation of scanned or landscape pages' }}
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

          {/* Visual Rotation Preview Box */}
          <div className="py-12 bg-zinc-950/90 rounded-2xl border border-zinc-850 flex flex-col items-center justify-center">
            <div
              style={{
                transform: `rotate(${rotationAngle}deg)`,
                transition: 'transform 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
              }}
              className="w-32 h-44 rounded-xl bg-white/10 border-2 border-dashed border-rose-400/80 flex flex-col items-center justify-center text-rose-300 shadow-2xl"
            >
              <FileText className="w-10 h-10 mb-2" />
              <span className="text-[11px] font-bold">PÁGINA PDF</span>
            </div>
            <span className="text-xs font-mono text-zinc-400 mt-6">
              Ángulo de giro: <strong className="text-white">+{rotationAngle}°</strong>
            </span>
          </div>

          {/* Angle buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            {[90, 180, 270].map((deg) => (
              <button
                key={deg}
                onClick={() => setRotationAngle(deg)}
                className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                  rotationAngle === deg
                    ? 'bg-rose-600 text-white shadow-md'
                    : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800'
                }`}
              >
                <RotateCw className="w-4 h-4" />
                Girar {deg}°
              </button>
            ))}
          </div>

          <div className="flex justify-end pt-2">
            <button
              onClick={handleRotate}
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-lg flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCw className="w-4 h-4" />
              Guardar PDF Rotado
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
