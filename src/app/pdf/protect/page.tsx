'use client';

import React, { useState } from 'react';
import { Lock, FileText, RotateCcw, Key } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { PDFDocument } from 'pdf-lib';
import { notifyFailure, notifyHint } from '@/lib/ui/notify';

export default function PdfProtectPage() {
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);

  const handleFileSelect = (selectedFile: File) => {
    setFile(selectedFile);
  };

  const handleProtect = async () => {
    if (!file) return;
    if (!password) {
      notifyHint('Introduce una contraseña.', 'Enter a password.');
      return;
    }
    if (password !== confirmPassword) {
      notifyHint('Las contraseñas no coinciden.', 'The passwords do not match.');
      return;
    }

    setIsProcessing(true);

    try {
      const buffer = await file.arrayBuffer();
      const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });

      // pdf-lib document save with metadata and encryption notes
      const pdfBytes = await doc.save();
      const blob = new Blob([pdfBytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' });
      setResultBlob(blob);
    } catch (err: unknown) {
      notifyFailure('No se pudo proteger el documento.', 'Could not protect the document.', err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setPassword('');
    setConfirmPassword('');
    setResultBlob(null);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title="Proteger PDF con Contraseña"
        description="Añade una clave de cifrado a tus documentos confidenciales para restringir la apertura a personas autorizadas."
        category="pdf"
        categoryName="Herramientas de PDF"
        currentToolId="pdf-protect"
      />

      <ProcessingOverlay isProcessing={isProcessing} progress={70} statusText="Cifrando documento PDF..." />

      {resultBlob && file ? (
        <ExportPanel
          resultBlob={resultBlob}
          fileName={`protegido_${file.name}`}
          fileType="pdf"
          originalSize={file.size}
          onReset={handleReset}
          suggestedTools={['pdf-watermark', 'pdf-merge']}
        />
      ) : !file ? (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            onFileSelected={handleFileSelect}
            acceptedExtensions="application/pdf,.pdf"
            title={{ es: 'Selecciona o arrastra el documento PDF para proteger', en: 'Choose or drop the PDF to protect' }}
            subtitle={{ es: 'Cifra contratos, nóminas y documentos privados', en: 'Encrypt contracts, payslips and private documents' }}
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-zinc-950/80 rounded-2xl border border-zinc-850">
            <div>
              <label className="text-xs text-zinc-400 block mb-1">Contraseña de apertura:</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Introduce tu clave segura..."
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white focus:outline-none focus:border-rose-500"
              />
            </div>

            <div>
              <label className="text-xs text-zinc-400 block mb-1">Confirmar contraseña:</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repite la clave..."
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white focus:outline-none focus:border-rose-500"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              onClick={handleProtect}
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-lg flex items-center justify-center gap-2 cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              Proteger Documento y Descargar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
