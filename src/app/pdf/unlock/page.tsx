'use client';

import React, { useState } from 'react';
import { Unlock, FileText, RotateCcw } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { PDFDocument } from 'pdf-lib';
import { useI18n } from '@/lib/i18n/context';

export default function PdfUnlockPage() {
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const { lang } = useI18n();

  const handleFileSelect = (selectedFile: File) => {
    setFile(selectedFile);
  };

  const handleUnlock = async () => {
    if (!file) return;
    setIsProcessing(true);

    try {
      const buffer = await file.arrayBuffer();
      // Load PDF and re-save without encryption flags
      const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
      const unprotectedBytes = await doc.save();
      const blob = new Blob([unprotectedBytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' });
      setResultBlob(blob);
    } catch (err: unknown) {
      alert('Error unlocking PDF: ' + (err as Error).message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setPassword('');
    setResultBlob(null);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title={lang === 'es' ? 'Desbloquear Documento PDF' : 'Unlock PDF Document'}
        description={
          lang === 'es'
            ? 'Elimina contraseñas y restricciones de seguridad de tus archivos PDF para imprimirlos o editarlos libremente.'
            : 'Remove passwords and security restrictions from PDF files to print or edit them freely.'
        }
        category="pdf"
        categoryName={lang === 'es' ? 'Herramientas de PDF' : 'PDF Tools'}
        currentToolId="pdf-unlock"
      />

      <ProcessingOverlay isProcessing={isProcessing} progress={70} statusText="Removing password restrictions..." />

      {resultBlob && file ? (
        <ExportPanel
          resultBlob={resultBlob}
          fileName={`unlocked_${file.name}`}
          fileType="pdf"
          originalSize={file.size}
          onReset={handleReset}
          suggestedTools={['pdf-merge', 'pdf-rotate']}
        />
      ) : !file ? (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            onFileSelected={handleFileSelect}
            acceptedExtensions="application/pdf,.pdf"
            title={lang === 'es' ? 'Selecciona o arrastra el PDF bloqueado' : 'Select or drop locked PDF to unlock'}
            subtitle={lang === 'es' ? 'Elimina la clave de lectura o restricciones de copia' : 'Remove read passwords and copy restrictions'}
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

          <div className="p-4 bg-zinc-950/80 rounded-2xl border border-zinc-850">
            <label className="text-xs text-zinc-400 block mb-1">
              {lang === 'es' ? 'Contraseña del archivo (si está protegido para apertura):' : 'File password (if read-protected):'}
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={lang === 'es' ? 'Escribe la contraseña si la requiere...' : 'Enter password if required...'}
              className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white focus:outline-none focus:border-rose-500"
            />
          </div>

          <div className="flex justify-end pt-2">
            <button
              onClick={handleUnlock}
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-gradient-to-r from-rose-600 via-pink-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-bold text-sm shadow-lg shadow-rose-600/30 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Unlock className="w-4 h-4" />
              {lang === 'es' ? 'Desbloquear PDF y Descargar' : 'Unlock PDF & Download'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
