'use client';

import React, { useState, useRef } from 'react';
import { Activity, Play, Pause, RotateCcw } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import {
  fileToAudioBuffer,
  audioBufferToWav,
  getAudioContext,
} from '@/lib/audio/audio-engine';
import { useI18n } from '@/lib/i18n/context';

export default function AudioPitchPage() {
  const [file, setFile] = useState<File | null>(null);
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const [semitones, setSemitones] = useState<number>(2); // -12 to +12
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);

  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const { lang } = useI18n();

  const handleFileSelect = async (selectedFile: File) => {
    setFile(selectedFile);
    setIsProcessing(true);
    try {
      const buffer = await fileToAudioBuffer(selectedFile);
      setAudioBuffer(buffer);
    } catch (err: unknown) {
      alert('Error reading audio: ' + (err as Error).message);
    } finally {
      setIsProcessing(false);
    }
  };

  const playbackRate = Math.pow(2, semitones / 12);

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
      source.playbackRate.value = playbackRate;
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
      const offlineCtx = new OfflineAudioContext(
        audioBuffer.numberOfChannels,
        Math.floor(audioBuffer.length / playbackRate),
        audioBuffer.sampleRate
      );

      const source = offlineCtx.createBufferSource();
      source.buffer = audioBuffer;
      source.playbackRate.value = playbackRate;
      source.connect(offlineCtx.destination);
      source.start(0);

      const rendered = await offlineCtx.startRendering();
      const wav = audioBufferToWav(rendered);
      setResultBlob(wav);
    } catch (err: unknown) {
      alert('Error rendering pitch: ' + (err as Error).message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    if (sourceRef.current) sourceRef.current.stop();
    setFile(null);
    setAudioBuffer(null);
    setResultBlob(null);
    setSemitones(0);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title={lang === 'es' ? 'Cambiar Tono de Audio (Pitch)' : 'Change Audio Pitch'}
        description={
          lang === 'es'
            ? 'Transpón el tono de canciones, pistas o voces en semitonos (-12 a +12) de forma limpia.'
            : 'Transpose song pitch and key in semitones (-12 to +12) cleanly in your browser.'
        }
        category="audio"
        categoryName={lang === 'es' ? 'Herramientas de Audio' : 'Audio Tools'}
        currentToolId="audio-pitch"
      />

      <ProcessingOverlay isProcessing={isProcessing} progress={65} statusText="Transposing audio buffer..." />

      {resultBlob && file ? (
        <ExportPanel
          resultBlob={resultBlob}
          fileName={`pitch_${semitones > 0 ? `+${semitones}` : semitones}st_${file.name.replace(/\.[^/.]+$/, '')}.wav`}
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
            title={lang === 'es' ? 'Selecciona o arrastra el audio para cambiar tono' : 'Select or drop audio to change pitch'}
            subtitle={lang === 'es' ? 'Ajusta semitonos arriba o abajo' : 'Transpose semitones up or down'}
            icon="audio"
          />
        </div>
      ) : (
        <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-zinc-800 shadow-2xl space-y-6">
          <div className="bg-zinc-950/90 rounded-2xl p-6 border border-zinc-850 text-center">
            <span className="text-4xl font-extrabold text-amber-400 font-mono block mb-2">
              {semitones > 0 ? `+${semitones}` : semitones} {lang === 'es' ? 'Semitonos' : 'Semitones'}
            </span>
            <p className="text-xs text-zinc-400 mb-6 font-mono">
              {semitones === 0
                ? 'Tono original'
                : semitones > 0
                ? `Transposición ascendente (${semitones} st)`
                : `Transposición descendente (${semitones} st)`}
            </p>

            <input
              type="range"
              min={-12}
              max={12}
              step={1}
              value={semitones}
              onChange={(e) => {
                const val = parseInt(e.target.value, 10);
                setSemitones(val);
                if (sourceRef.current) {
                  sourceRef.current.playbackRate.value = Math.pow(2, val / 12);
                }
              }}
              className="w-full max-w-lg mx-auto h-2.5 bg-zinc-800 rounded-lg cursor-pointer accent-amber-500"
            />
            <div className="flex justify-between max-w-lg mx-auto text-[10px] text-zinc-500 font-mono mt-2">
              <span>-12 st (Octava abajo)</span>
              <span>0 (Original)</span>
              <span>+12 st (Octava arriba)</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <button
                onClick={togglePlay}
                className="w-12 h-12 rounded-2xl bg-amber-500 hover:bg-amber-400 text-black font-bold flex items-center justify-center shadow-lg shadow-amber-500/25 cursor-pointer"
              >
                {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
              </button>
              <span className="text-xs text-zinc-400">Preview pitch</span>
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
                className="flex-1 sm:flex-none px-8 py-3.5 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-pink-500 hover:from-amber-400 hover:to-pink-400 text-white font-bold text-sm shadow-lg shadow-amber-500/25 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Activity className="w-4 h-4" />
                {lang === 'es' ? 'Guardar con nuevo Tono' : 'Save Pitch Shifted Audio'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
