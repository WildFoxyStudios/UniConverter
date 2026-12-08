'use client';

import React, { useState } from 'react';
import { ShieldCheck, Copy, Check, RotateCcw } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { calculateFileHash } from '@/lib/utilities/hash-engine';
import { formatFileSize } from '@/lib/audio/audio-engine';
import { notifyFailure } from '@/lib/ui/notify';

export default function FileHashPage() {
  const [file, setFile] = useState<File | null>(null);
  const [sha256, setSha256] = useState<string>('');
  const [sha512, setSha512] = useState<string>('');
  const [sha1, setSha1] = useState<string>('');
  const [compareHash, setCompareHash] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  const handleFileSelect = async (selectedFile: File) => {
    setFile(selectedFile);
    setIsProcessing(true);

    try {
      const [h256, h512, h1] = await Promise.all([
        calculateFileHash(selectedFile, 'SHA-256'),
        calculateFileHash(selectedFile, 'SHA-512'),
        calculateFileHash(selectedFile, 'SHA-1'),
      ]);
      setSha256(h256);
      setSha512(h512);
      setSha1(h1);
    } catch (err: unknown) {
      notifyFailure('No se pudo calcular el hash.', 'Could not compute the hash.', err);
    } finally {
      setIsProcessing(false);
    }
  };

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleReset = () => {
    setFile(null);
    setSha256('');
    setSha512('');
    setSha1('');
    setCompareHash('');
  };

  const cleanCompare = compareHash.trim().toLowerCase();
  const isMatch =
    cleanCompare.length > 0 &&
    (cleanCompare === sha256 || cleanCompare === sha512 || cleanCompare === sha1);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title="Generador de Hash y Checksum de Archivos"
        description="Calcula sumas criptográficas SHA-256, SHA-512 y SHA-1 para verificar la autenticidad e integridad de cualquier archivo."
        category="utilities"
        categoryName="Utilidades"
        currentToolId="hash-checksum"
      />

      {!file ? (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            onFileSelected={handleFileSelect}
            title={{ es: 'Selecciona o arrastra cualquier archivo para verificar su hash', en: 'Choose or drop any file to check its hash' }}
            subtitle={{ es: 'Calcula sumas de integridad SHA-256 sin subir el archivo', en: 'Compute SHA-256 checksums without uploading the file' }}
            icon="universal"
          />
        </div>
      ) : (
        <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-zinc-800 shadow-2xl space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center font-bold">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-white text-sm truncate max-w-xs sm:max-w-md">{file.name}</h3>
                <p className="text-xs text-zinc-400 font-mono">{formatFileSize(file.size)}</p>
              </div>
            </div>

            <button
              onClick={handleReset}
              className="text-xs text-zinc-400 hover:text-white px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Cambiar Archivo
            </button>
          </div>

          {/* Hash Results */}
          <div className="space-y-4">
            {/* SHA-256 */}
            <div className="p-4 rounded-2xl bg-zinc-950/80 border border-zinc-850">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-bold text-emerald-400 font-mono uppercase">SHA-256 (Recomendado)</span>
                <button
                  onClick={() => copyToClipboard(sha256, 'sha256')}
                  className="text-xs text-zinc-400 hover:text-white flex items-center gap-1 cursor-pointer"
                >
                  {copiedKey === 'sha256' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedKey === 'sha256' ? 'Copiado' : 'Copiar'}
                </button>
              </div>
              <p className="font-mono text-xs text-zinc-300 break-all select-all">{sha256 || 'Calculando...'}</p>
            </div>

            {/* SHA-512 */}
            <div className="p-4 rounded-2xl bg-zinc-950/80 border border-zinc-850">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-bold text-indigo-400 font-mono uppercase">SHA-512</span>
                <button
                  onClick={() => copyToClipboard(sha512, 'sha512')}
                  className="text-xs text-zinc-400 hover:text-white flex items-center gap-1 cursor-pointer"
                >
                  {copiedKey === 'sha512' ? <Check className="w-3.5 h-3.5 text-indigo-400" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedKey === 'sha512' ? 'Copiado' : 'Copiar'}
                </button>
              </div>
              <p className="font-mono text-xs text-zinc-300 break-all select-all">{sha512 || 'Calculando...'}</p>
            </div>

            {/* SHA-1 */}
            <div className="p-4 rounded-2xl bg-zinc-950/80 border border-zinc-850">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-bold text-amber-400 font-mono uppercase">SHA-1</span>
                <button
                  onClick={() => copyToClipboard(sha1, 'sha1')}
                  className="text-xs text-zinc-400 hover:text-white flex items-center gap-1 cursor-pointer"
                >
                  {copiedKey === 'sha1' ? <Check className="w-3.5 h-3.5 text-amber-400" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedKey === 'sha1' ? 'Copiado' : 'Copiar'}
                </button>
              </div>
              <p className="font-mono text-xs text-zinc-300 break-all select-all">{sha1 || 'Calculando...'}</p>
            </div>
          </div>

          {/* Hash Verification / Compare Tool */}
          <div className="p-4 rounded-2xl bg-zinc-950/80 border border-zinc-850">
            <label className="text-xs font-semibold text-zinc-300 block mb-2">
              Verificador de Hash (pega aquí el hash esperado para comprobar si coincide):
            </label>
            <input
              type="text"
              value={compareHash}
              onChange={(e) => setCompareHash(e.target.value)}
              placeholder="Pega aquí el hash SHA-256 o SHA-1 oficial..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-mono text-white focus:outline-none focus:border-blue-500 mb-2"
            />

            {cleanCompare && (
              <div className={`p-2.5 rounded-xl text-xs flex items-center gap-2 ${
                isMatch ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-red-500/20 text-red-300 border border-red-500/30'
              }`}>
                {isMatch ? <Check className="w-4 h-4 text-emerald-400" /> : <span>✕</span>}
                <span>
                  {isMatch
                    ? '¡El hash coincide exactamente! El archivo es auténtico y no ha sido modificado.'
                    : 'El hash NO coincide con ninguno de los valores calculados.'}
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
