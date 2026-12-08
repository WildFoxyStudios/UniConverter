'use client';

import React, { useState, useEffect } from 'react';
import { Scissors, RotateCcw, Volume2, Sparkles, Check, Sliders } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { WaveformCanvas } from '@/components/shared/WaveformCanvas';
import {
  fileToAudioBuffer,
  audioBufferToWav,
  formatTime,
} from '@/lib/audio/audio-engine';
import { notifyFailure } from '@/lib/ui/notify';

export default function AudioCutterPage() {
  const [file, setFile] = useState<File | null>(null);
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const [startTime, setStartTime] = useState<number>(0);
  const [endTime, setEndTime] = useState<number>(10);
  const [fadeIn, setFadeIn] = useState<number>(0); // seconds
  const [fadeOut, setFadeOut] = useState<number>(0);

  // Processing state
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);

  const handleFileSelect = async (selectedFile: File) => {
    setFile(selectedFile);
    setIsProcessing(true);
    setProgress(30);

    try {
      const buffer = await fileToAudioBuffer(selectedFile);
      setAudioBuffer(buffer);
      setStartTime(0);
      setEndTime(buffer.duration);
      setProgress(100);
    } catch (err: unknown) {
      notifyFailure('No se pudo leer el audio.', 'Could not read the audio file.', err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCut = async () => {
    if (!audioBuffer || !file) return;
    setIsProcessing(true);
    setProgress(50);

    try {
      // Encode selected chunk to high-fidelity 16-bit PCM WAV
      const wavBlob = audioBufferToWav(audioBuffer, startTime, endTime, fadeIn, fadeOut);
      setProgress(100);
      setResultBlob(wavBlob);
    } catch (err: unknown) {
      notifyFailure('No se pudo procesar el audio.', 'Could not process the audio.', err);
    } finally {
      setIsProcessing(false);
    }
  };

  // Pro Keyboard Shortcuts Listener
  useEffect(() => {
    if (!audioBuffer) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setStartTime((prev) => Math.max(0, prev - 0.1));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setStartTime((prev) => Math.min(endTime - 0.2, prev + 0.1));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [audioBuffer, endTime]);

  const handleReset = () => {
    setFile(null);
    setAudioBuffer(null);
    setResultBlob(null);
    setProgress(0);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title="Cortador de Audio"
        description="Recorta canciones y audios con visualizador de onda milimétrico y efectos de entrada/salida gradual."
        category="audio"
        categoryName="Herramientas de Audio"
        currentToolId="audio-cutter"
      />

      <ProcessingOverlay
        isProcessing={isProcessing}
        progress={progress}
        statusText="Procesando onda y codificando PCM..."
      />

      {resultBlob && file ? (
        <ExportPanel
          resultBlob={resultBlob}
          fileName={`cortado_${file.name.replace(/\.[^/.]+$/, '')}.wav`}
          fileType="audio"
          originalSize={file.size}
          onReset={handleReset}
          suggestedTools={['audio-equalizer', 'audio-volume', 'audio-joiner', 'audio-speed']}
        />
      ) : !audioBuffer ? (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            onFileSelected={handleFileSelect}
            acceptedExtensions="audio/*,.mp3,.wav,.ogg,.aac,.flac,.m4a"
            title={{ es: 'Selecciona o arrastra una canción o audio', en: 'Choose or drop a song or audio file' }}
            subtitle={{ es: 'Compatible con MP3, WAV, M4A, FLAC, OGG y AAC', en: 'MP3, WAV, M4A, FLAC, OGG and AAC' }}
            icon="audio"
          />
        </div>
      ) : (
        <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-zinc-800 shadow-2xl space-y-6">
          {/* Shortcuts Toolbar */}
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span className="font-semibold text-zinc-300">Editor de Onda Interactiva</span>
            <div className="hidden sm:flex items-center gap-2 text-[10px] text-zinc-400">
              <span className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-700 font-mono text-amber-300">Space</kbd> Play/Pausa
              </span>
              <span className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-700 font-mono text-amber-300">←/→</kbd> Ajustar ±0.1s
              </span>
            </div>
          </div>

          {/* Waveform Canvas */}
          <WaveformCanvas
            audioBuffer={audioBuffer}
            startTime={startTime}
            endTime={endTime}
            onRangeChange={(start, end) => {
              setStartTime(start);
              setEndTime(end);
            }}
            fadeInSec={fadeIn}
            fadeOutSec={fadeOut}
          />

          {/* Fade controls & precision adjustments */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-4 bg-zinc-950/80 rounded-2xl border border-zinc-850">
            {/* Fade In */}
            <div>
              <div className="flex justify-between items-center text-xs mb-1">
                <span className="text-zinc-400">Fundido de entrada (Fade In):</span>
                <span className="font-mono text-indigo-400 font-bold">{fadeIn}s</span>
              </div>
              <input
                type="range"
                min={0}
                max={5}
                step={0.5}
                value={fadeIn}
                onChange={(e) => setFadeIn(parseFloat(e.target.value))}
                className="w-full h-1.5 bg-zinc-800 rounded-lg cursor-pointer accent-indigo-500"
              />
            </div>

            {/* Fade Out */}
            <div>
              <div className="flex justify-between items-center text-xs mb-1">
                <span className="text-zinc-400">Fundido de salida (Fade Out):</span>
                <span className="font-mono text-purple-400 font-bold">{fadeOut}s</span>
              </div>
              <input
                type="range"
                min={0}
                max={5}
                step={0.5}
                value={fadeOut}
                onChange={(e) => setFadeOut(parseFloat(e.target.value))}
                className="w-full h-1.5 bg-zinc-800 rounded-lg cursor-pointer accent-purple-500"
              />
            </div>

            {/* Precision timestamps inputs */}
            <div className="flex items-center gap-2">
              <div className="flex-1">
                <span className="text-[10px] text-zinc-500 block">Inicio exacto (s):</span>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max={endTime}
                  value={startTime.toFixed(2)}
                  onChange={(e) => setStartTime(Math.max(0, parseFloat(e.target.value) || 0))}
                  className="w-full px-2 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-xs font-mono text-zinc-200"
                />
              </div>
              <div className="flex-1">
                <span className="text-[10px] text-zinc-500 block">Fin exacto (s):</span>
                <input
                  type="number"
                  step="0.1"
                  min={startTime}
                  max={audioBuffer.duration}
                  value={endTime.toFixed(2)}
                  onChange={(e) => setEndTime(Math.min(audioBuffer.duration, parseFloat(e.target.value) || 0))}
                  className="w-full px-2 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-xs font-mono text-zinc-200"
                />
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
            <button
              onClick={handleReset}
              className="w-full sm:w-auto px-5 py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-800 text-sm font-medium transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Cambiar Audio
            </button>

            <button
              onClick={handleCut}
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Scissors className="w-4 h-4" />
              Guardar Audio Recortado
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
