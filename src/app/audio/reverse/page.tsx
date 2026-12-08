'use client';

import React, { useState } from 'react';
import { RotateCcw, Play, Pause, Sparkles } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import {
  fileToAudioBuffer,
  reverseAudioBuffer,
  audioBufferToWav,
} from '@/lib/audio/audio-engine';
import { notifyFailure } from '@/lib/ui/notify';

export default function AudioReversePage() {
  const [file, setFile] = useState<File | null>(null);
  const [reversedBlob, setReversedBlob] = useState<Blob | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleFileSelect = async (selectedFile: File) => {
    setFile(selectedFile);
    setIsProcessing(true);

    try {
      const buffer = await fileToAudioBuffer(selectedFile);
      const reversed = reverseAudioBuffer(buffer);
      const wav = audioBufferToWav(reversed);
      setReversedBlob(wav);
    } catch (err: unknown) {
      notifyFailure('No se pudo invertir el audio.', 'Could not reverse the audio.', err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setReversedBlob(null);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title="Invertir Audio (Reverse)"
        description="Invierte canciones o notas de voz para reproducirlas y exportarlas hacia atrás al instante."
        category="audio"
        categoryName="Herramientas de Audio"
        currentToolId="audio-reverse"
      />

      <ProcessingOverlay isProcessing={isProcessing} progress={60} statusText="Invirtiendo buffer de audio..." />

      {reversedBlob && file ? (
        <ExportPanel
          resultBlob={reversedBlob}
          fileName={`invertido_${file.name.replace(/\.[^/.]+$/, '')}.wav`}
          fileType="audio"
          originalSize={file.size}
          onReset={handleReset}
          suggestedTools={['audio-cutter', 'audio-equalizer', 'audio-volume']}
        />
      ) : (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            onFileSelected={handleFileSelect}
            acceptedExtensions="audio/*,.mp3,.wav,.ogg,.aac,.flac,.m4a"
            title={{ es: 'Selecciona o arrastra el audio para invertir', en: 'Choose or drop audio to reverse' }}
            subtitle={{ es: 'Invierte samples vocales, instrumentos o canciones completas', en: 'Reverse vocal samples, instruments or whole songs' }}
            icon="audio"
          />
        </div>
      )}
    </div>
  );
}
