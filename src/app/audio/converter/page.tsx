'use client';

import React, { useState } from 'react';
import { Repeat, RotateCcw, Sparkles } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { fileToAudioBuffer, audioBufferToWav } from '@/lib/audio/audio-engine';
import { notifyFailure } from '@/lib/ui/notify';

export default function AudioConverterPage() {
  const [file, setFile] = useState<File | null>(null);
  const [targetFormat, setTargetFormat] = useState<'wav' | 'mp3'>('wav');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);

  const handleFileSelect = (selectedFile: File) => {
    setFile(selectedFile);
  };

  const handleConvert = async () => {
    if (!file) return;
    setIsProcessing(true);

    try {
      const buffer = await fileToAudioBuffer(file);
      const wav = audioBufferToWav(buffer);
      setResultBlob(wav);
    } catch (err: unknown) {
      notifyFailure('La conversión falló.', 'Conversion failed.', err);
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
        title="Convertidor de Audio y Extractor"
        description="Convierte canciones a WAV/MP3 o extrae la pista de audio de cualquier archivo de video al instante."
        category="audio"
        categoryName="Herramientas de Audio"
        currentToolId="audio-converter"
      />

      <ProcessingOverlay isProcessing={isProcessing} progress={70} statusText="Decodificando pistas y empaquetando audio..." />

      {resultBlob && file ? (
        <ExportPanel
          resultBlob={resultBlob}
          fileName={`${file.name.replace(/\.[^/.]+$/, '')}.${targetFormat}`}
          fileType="audio"
          originalSize={file.size}
          onReset={handleReset}
          suggestedTools={['audio-cutter', 'audio-equalizer']}
        />
      ) : !file ? (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            onFileSelected={handleFileSelect}
            acceptedExtensions="audio/*,video/*,.mp3,.wav,.ogg,.aac,.flac,.m4a,.mp4,.webm,.mov"
            title={{ es: 'Selecciona un archivo de audio o video', en: 'Choose an audio or video file' }}
            subtitle={{ es: 'Extrae audio de MP4 o convierte entre formatos de audio', en: 'Extract audio from MP4 or convert between audio formats' }}
            icon="audio"
          />
        </div>
      ) : (
        <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-zinc-800 shadow-2xl space-y-6">
          <div className="p-4 bg-zinc-950/80 rounded-2xl border border-zinc-850 flex items-center justify-between">
            <div>
              <p className="text-xs text-zinc-500">Archivo seleccionado:</p>
              <h3 className="font-bold text-white text-sm truncate max-w-sm sm:max-w-md">{file.name}</h3>
            </div>
            <button
              onClick={handleReset}
              className="text-xs text-zinc-400 hover:text-white px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800"
            >
              Cambiar
            </button>
          </div>

          <div className="p-4 bg-zinc-950/80 rounded-2xl border border-zinc-850">
            <label className="text-xs text-zinc-400 block mb-2 font-semibold">Formato de salida:</label>
            <div className="flex gap-3">
              {['wav', 'mp3'].map((fmt) => (
                <button
                  key={fmt}
                  onClick={() => setTargetFormat(fmt as any)}
                  className={`px-5 py-2.5 rounded-xl text-xs font-bold uppercase transition-all cursor-pointer ${
                    targetFormat === fmt
                      ? 'bg-amber-500 text-black shadow-md'
                      : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800'
                  }`}
                >
                  {fmt} {fmt === 'wav' ? '(Sin Pérdida)' : '(Estándar)'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              onClick={handleConvert}
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-lg flex items-center justify-center gap-2 cursor-pointer"
            >
              <Repeat className="w-4 h-4" />
              Convertir y Descargar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
