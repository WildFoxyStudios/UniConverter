'use client';

import React, { useState, useRef } from 'react';
import { MicOff, Music, Play, Pause, RotateCcw } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { WaveformCanvas } from '@/components/shared/WaveformCanvas';
import {
  fileToAudioBuffer,
  audioBufferToWav,
  processVocalRemover,
  getAudioContext,
  formatTime,
} from '@/lib/audio/audio-engine';
import { useI18n } from '@/lib/i18n/context';
import { notifyFailure } from '@/lib/ui/notify';

export default function VocalRemoverPage() {
  const [file, setFile] = useState<File | null>(null);
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const [processedBuffer, setProcessedBuffer] = useState<AudioBuffer | null>(null);

  const [mode, setMode] = useState<'remove' | 'isolate'>('remove');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);

  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const { lang } = useI18n();

  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const startTimeRef = useRef<number>(0);
  const animFrameRef = useRef<number>(0);

  const handleFileSelect = async (selectedFile: File) => {
    setFile(selectedFile);
    setIsProcessing(true);
    setProgress(25);
    try {
      const buffer = await fileToAudioBuffer(selectedFile);
      setAudioBuffer(buffer);
      setProgress(60);

      const res = processVocalRemover(buffer, 'remove');
      setProcessedBuffer(res);
      setProgress(100);
    } catch (err: unknown) {
      notifyFailure('No se pudo leer el audio.', 'Could not read the audio file.', err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleModeChange = (newMode: 'remove' | 'isolate') => {
    setMode(newMode);
    if (!audioBuffer) return;
    stopAudio();
    const res = processVocalRemover(audioBuffer, newMode);
    setProcessedBuffer(res);
  };

  const playAudio = () => {
    const buf = processedBuffer || audioBuffer;
    if (!buf) return;
    const ctx = getAudioContext();
    stopAudio();

    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(ctx.destination);
    src.start(0, currentTime);
    startTimeRef.current = ctx.currentTime - currentTime;
    sourceNodeRef.current = src;
    setIsPlaying(true);

    const updateTime = () => {
      const cur = ctx.currentTime - startTimeRef.current;
      if (cur >= buf.duration) {
        setIsPlaying(false);
        setCurrentTime(0);
      } else {
        setCurrentTime(cur);
        animFrameRef.current = requestAnimationFrame(updateTime);
      }
    };
    animFrameRef.current = requestAnimationFrame(updateTime);
  };

  const stopAudio = () => {
    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.stop();
      } catch {}
      sourceNodeRef.current.disconnect();
      sourceNodeRef.current = null;
    }
    cancelAnimationFrame(animFrameRef.current);
    setIsPlaying(false);
  };

  const handleTogglePlay = () => {
    if (isPlaying) stopAudio();
    else playAudio();
  };

  const handleExport = () => {
    if (!processedBuffer) return;
    setIsProcessing(true);
    setProgress(50);
    try {
      const wav = audioBufferToWav(processedBuffer);
      setResultBlob(wav);
      setProgress(100);
    } catch (err: unknown) {
      notifyFailure('No se pudo exportar el audio.', 'Could not export the audio.', err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    stopAudio();
    setFile(null);
    setAudioBuffer(null);
    setProcessedBuffer(null);
    setResultBlob(null);
    setCurrentTime(0);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title={lang === 'es' ? 'Separador de Voz / Karaoke' : 'Vocal Remover'}
        description={
          lang === 'es'
            ? 'Extrae pistas instrumentales o aísla voces directamente en tu navegador usando cancelación de fase estéreo.'
            : 'Extract instrumental tracks or isolate vocal stems directly in your browser using stereo phase cancellation.'
        }
        category="audio"
        categoryName={lang === 'es' ? 'Herramientas de Audio' : 'Audio Tools'}
        currentToolId="audio-vocal-remover"
      />

      {!file ? (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            acceptedExtensions="audio/*,.mp3,.wav,.flac,.m4a"
            onFileSelected={handleFileSelect}
            title={lang === 'es' ? 'Arrastra la canción aquí para separar la voz' : 'Drop stereo song here to separate vocals'}
            icon="audio"
          />
        </div>
      ) : resultBlob ? (
        <ExportPanel
          resultBlob={resultBlob}
          fileName={`${mode === 'remove' ? 'instrumental' : 'vocals'}-${file.name.replace(/\.[^/.]+$/, '')}.wav`}
          fileType="audio"
          originalSize={file.size}
          onReset={handleReset}
        />
      ) : (
        <div className="space-y-6">
          <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-6 space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Music className="w-5 h-5 text-amber-400" />
                <span className="text-zinc-200 font-semibold">{file.name}</span>
              </div>
              <div className="flex items-center gap-2 bg-zinc-850 p-1 rounded-xl border border-zinc-700/60">
                <button
                  onClick={() => handleModeChange('remove')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    mode === 'remove'
                      ? 'bg-amber-500 text-black shadow-md'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Karaoke (Remove Vocals)
                </button>
                <button
                  onClick={() => handleModeChange('isolate')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    mode === 'isolate'
                      ? 'bg-amber-500 text-black shadow-md'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Isolate Vocals (Acapella)
                </button>
              </div>
            </div>

            {processedBuffer && (
              <WaveformCanvas
                audioBuffer={processedBuffer}
                startTime={0}
                endTime={processedBuffer.duration}
                onRangeChange={() => {}}
              />
            )}

            <div className="flex items-center justify-between pt-4 border-t border-zinc-800">
              <div className="flex items-center gap-4">
                <button
                  onClick={handleTogglePlay}
                  className="p-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-full font-bold transition shadow-lg cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
                </button>
                <span className="text-sm font-mono text-zinc-300">
                  {formatTime(currentTime)} / {formatTime(processedBuffer?.duration || 0)}
                </span>
              </div>

              <button
                onClick={handleExport}
                className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-black font-semibold rounded-xl shadow-lg transition cursor-pointer"
              >
                Export {mode === 'remove' ? 'Instrumental' : 'Vocals'} (WAV)
              </button>
            </div>
          </div>
        </div>
      )}

      <ProcessingOverlay
        isProcessing={isProcessing}
        progress={progress}
        statusText={lang === 'es' ? 'Separando frecuencias vocales...' : 'Separating vocal frequencies locally...'}
      />
    </div>
  );
}
