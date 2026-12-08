'use client';

import React, { useState, useRef } from 'react';
import { Gauge, Play, Pause, RotateCcw } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import {
  fileToAudioBuffer,
  audioBufferToWav,
  getAudioContext,
} from '@/lib/audio/audio-engine';
import { notifyFailure } from '@/lib/ui/notify';

export default function AudioSpeedPitchPage() {
  const [file, setFile] = useState<File | null>(null);
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const [speed, setSpeed] = useState<number>(1.25);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);

  const sourceRef = useRef<AudioBufferSourceNode | null>(null);

  const handleFileSelect = async (selectedFile: File) => {
    setFile(selectedFile);
    setIsProcessing(true);
    try {
      const buffer = await fileToAudioBuffer(selectedFile);
      setAudioBuffer(buffer);
    } catch (err: unknown) {
      notifyFailure('No se pudo leer el audio.', 'Could not read the audio file.', err);
    } finally {
      setIsProcessing(false);
    }
  };

  const togglePlay = () => {
    if (!audioBuffer) return;
    const ctx = getAudioContext();

    if (isPlaying) {
      sourceRef.current?.stop();
      sourceRef.current = null;
      setIsPlaying(false);
    } else {
      const source = ctx.createBufferSource();
      source.buffer = audioBuffer;
      source.playbackRate.value = speed;
      source.connect(ctx.destination);
      source.start(0);

      sourceRef.current = source;
      setIsPlaying(true);

      source.onended = () => setIsPlaying(false);
    }
  };

  const handleExport = async () => {
    if (!audioBuffer || !file) return;
    setIsProcessing(true);

    try {
      // Render speed adjusted buffer using OfflineAudioContext
      const offlineCtx = new OfflineAudioContext(
        audioBuffer.numberOfChannels,
        Math.floor(audioBuffer.length / speed),
        audioBuffer.sampleRate
      );

      const source = offlineCtx.createBufferSource();
      source.buffer = audioBuffer;
      source.playbackRate.value = speed;
      source.connect(offlineCtx.destination);
      source.start(0);

      const rendered = await offlineCtx.startRendering();
      const wav = audioBufferToWav(rendered);
      setResultBlob(wav);
    } catch (err: unknown) {
      notifyFailure('No se pudo exportar.', 'Export failed.', err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    if (sourceRef.current) sourceRef.current.stop();
    setFile(null);
    setAudioBuffer(null);
    setResultBlob(null);
    setSpeed(1.25);
    setIsPlaying(false);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title="Cambiar Velocidad y Tono de Audio"
        description="Acelera canciones, ajusta tempo de backing tracks o ralentiza audios de aprendizaje."
        category="audio"
        categoryName="Herramientas de Audio"
        currentToolId="audio-speed"
      />

      <ProcessingOverlay isProcessing={isProcessing} progress={60} statusText="Ajustando velocidad de muestreo..." />

      {resultBlob && file ? (
        <ExportPanel
          resultBlob={resultBlob}
          fileName={`velocidad_${speed}x_${file.name.replace(/\.[^/.]+$/, '')}.wav`}
          fileType="audio"
          originalSize={file.size}
          onReset={handleReset}
          suggestedTools={['audio-cutter', 'audio-equalizer']}
        />
      ) : !audioBuffer ? (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            onFileSelected={handleFileSelect}
            acceptedExtensions="audio/*,.mp3,.wav,.ogg,.aac,.flac,.m4a"
            title={{ es: 'Selecciona o arrastra el audio para cambiar velocidad', en: 'Choose or drop audio to change its speed' }}
            subtitle={{ es: 'Modifica la velocidad de reproducción', en: 'Change the playback speed' }}
            icon="audio"
          />
        </div>
      ) : (
        <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-zinc-800 shadow-2xl space-y-6">
          <div className="bg-zinc-950/90 rounded-2xl p-6 border border-zinc-850 text-center">
            <span className="text-4xl font-extrabold text-white font-mono block mb-4">{speed.toFixed(2)}x</span>
            <input
              type="range"
              min={0.5}
              max={2.5}
              step={0.05}
              value={speed}
              onChange={(e) => {
                const val = parseFloat(e.target.value);
                setSpeed(val);
                if (sourceRef.current) sourceRef.current.playbackRate.value = val;
              }}
              className="w-full max-w-lg mx-auto h-2.5 bg-zinc-800 rounded-lg cursor-pointer accent-amber-500"
            />
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <button
                onClick={togglePlay}
                className="w-12 h-12 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold flex items-center justify-center shadow-lg cursor-pointer"
              >
                {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
              </button>
              <span className="text-xs text-zinc-400">Escuchar cambio</span>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <button
                onClick={handleReset}
                className="flex-1 sm:flex-none px-5 py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-800 text-sm font-medium transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              <button
                onClick={handleExport}
                className="flex-1 sm:flex-none px-8 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-lg transition-all cursor-pointer"
              >
                Guardar a {speed.toFixed(2)}x
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
