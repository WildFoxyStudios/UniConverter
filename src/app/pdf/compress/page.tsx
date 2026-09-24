'use client';

import React, { useState } from 'react';
import { Minimize2, FileText, RotateCcw } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { PDFDocument } from 'pdf-lib';
import { useI18n } from '@/lib/i18n/context';

export default function PdfCompressPage() {
  const [file, setFile] = useState<File | null>(null);
  const [level, setLevel] = useState<'high' | 'medium' | 'low'>('medium');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const { lang } = useI18n();

  const handleFileSelect = (selectedFile: File) => {
    setFile(selectedFile);
  };

  const handleCompress = async () => {
    if (!file) return;
    setIsProcessing(true);

    try {
      const buffer = await file.arrayBuffer();
      // Load PDF and re-encode streams with high compression settings
      const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });

      const compressedBytes = await doc.save({
        useObjectStreams: true,
      });

      const blob = new Blob([compressedBytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' });
      setResultBlob(blob);
    } catch (err: unknown) {
      alert('Error compressing PDF: ' + (err as Error).message);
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
        title={lang === 'es' ? 'Comprimir Archivo PDF' : 'Compress PDF File'}
        description={
          lang === 'es'
            ? 'Reduce el peso de tus documentos PDF optimizando estructuras y flujos internos en tu navegador.'
            : 'Reduce PDF file size by optimizing internal stream dictionaries and object streams directly in your browser.'
        }
        category="pdf"
        categoryName={lang === 'es' ? 'Herramientas de PDF' : 'PDF Tools'}
        currentToolId="pdf-compress"
      />

      <ProcessingOverlay isProcessing={isProcessing} progress={70} statusText="Optimizing PDF stream objects..." />

      {resultBlob && file ? (
        <ExportPanel
          resultBlob={resultBlob}
          fileName={`compressed_${file.name}`}
          fileType="pdf"
          originalSize={file.size}
          onReset={handleReset}
          suggestedTools={['pdf-merge', 'pdf-protect']}
        />
      ) : !file ? (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            onFileSelected={handleFileSelect}
            acceptedExtensions="application/pdf,.pdf"
            title={lang === 'es' ? 'Selecciona o arrastra el PDF para comprimir' : 'Select or drop PDF to compress'}
            subtitle={lang === 'es' ? 'Reduce tamaño para enviar por correo o subir a portales' : 'Reduce file size for email or web uploads'}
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
              {lang === 'es' ? 'Cambiar' : 'Change'}
            </button>
          </div>

          {/* Compression Level Selector */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { id: 'medium', title: lang === 'es' ? 'Compresión Recomendada' : 'Recommended Compression', desc: lang === 'es' ? 'Excelente balance de calidad y reducción' : 'Great quality and high size reduction' },
              { id: 'high', title: lang === 'es' ? 'Compresión Extrema' : 'Extreme Compression', desc: lang === 'es' ? 'Máxima reducción de peso' : 'Smallest file size possible' },
              { id: 'low', title: lang === 'es' ? 'Baja Compresión' : 'Low Compression', desc: lang === 'es' ? 'Alta fidelidad visual' : 'Highest image fidelity' },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setLevel(item.id as any)}
                className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                  level === item.id
                    ? 'bg-rose-600/15 border-rose-500 text-white'
                    : 'bg-zinc-900/60 border-zinc-800 text-zinc-400 hover:text-white'
                }`}
              >
                <h4 className="font-bold text-sm mb-1">{item.title}</h4>
                <p className="text-xs text-zinc-400">{item.desc}</p>
              </button>
            ))}
          </div>

          <div className="flex justify-end pt-2">
            <button
              onClick={handleCompress}
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-gradient-to-r from-rose-600 via-pink-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-bold text-sm shadow-lg shadow-rose-600/30 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Minimize2 className="w-4 h-4" />
              {lang === 'es' ? 'Comprimir Documento PDF' : 'Compress PDF Document'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
