'use client';

import React, { useState, useRef } from 'react';
import { Volume2, VolumeX, Play, Pause, RotateCcw } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import {
  fileToAudioBuffer,
  applyGainToBuffer,
  audioBufferToWav,
  getAudioContext,
} from '@/lib/audio/audio-engine';
import { notifyFailure } from '@/lib/ui/notify';

export default function AudioVolumePage() {
  const [file, setFile] = useState<File | null>(null);
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const [gain, setGain] = useState<number>(1.5);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);

  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);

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

  const handleGainChange = (newGain: number) => {
    setGain(newGain);
    if (gainNodeRef.current) {
      gainNodeRef.current.gain.setValueAtTime(newGain, getAudioContext().currentTime);
    }
  };

  const togglePlay = () => {
    if (!audioBuffer) return;
    const ctx = getAudioContext();

    if (isPlaying) {
      sourceRef.current?.stop();
      sourceRef.current?.disconnect();
      sourceRef.current = null;
      setIsPlaying(false);
    } else {
      const source = ctx.createBufferSource();
      source.buffer = audioBuffer;
      const gainNode = ctx.createGain();
      gainNode.gain.value = gain;

      source.connect(gainNode);
      gainNode.connect(ctx.destination);
      source.start(0);

      sourceRef.current = source;
      gainNodeRef.current = gainNode;
      setIsPlaying(true);

      source.onended = () => {
        setIsPlaying(false);
      };
    }
  };

  const handleExport = () => {
    if (!audioBuffer || !file) return;
    setIsProcessing(true);
    try {
      const boosted = applyGainToBuffer(audioBuffer, gain);
      const wav = audioBufferToWav(boosted);
      setResultBlob(wav);
    } catch (err: unknown) {
      notifyFailure('No se pudo procesar el archivo.', 'Could not process the file.', err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    if (sourceRef.current) sourceRef.current.stop();
    setFile(null);
    setAudioBuffer(null);
    setResultBlob(null);
    setGain(1.5);
    setIsPlaying(false);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title="Cambiar Volumen de Audio"
        description="Aumenta el volumen hasta 300% o reduce el volumen de pistas musicales y voces."
        category="audio"
        categoryName="Herramientas de Audio"
        currentToolId="audio-volume"
      />

      <ProcessingOverlay isProcessing={isProcessing} progress={80} statusText="Ajustando ganancia de decibelios..." />

      {resultBlob && file ? (
        <ExportPanel
          resultBlob={resultBlob}
          fileName={`volumen_${Math.round(gain * 100)}%_${file.name.replace(/\.[^/.]+$/, '')}.wav`}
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
            title={{ es: 'Selecciona o arrastra el audio para cambiar volumen', en: 'Choose or drop audio to change its volume' }}
            subtitle={{ es: 'Amplifica canciones o audios de voz grabados con poco volumen', en: 'Boost songs or voice recordings that are too quiet' }}
            icon="audio"
          />
        </div>
      ) : (
        <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-zinc-800 shadow-2xl space-y-6">
          {/* Preset Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-2 p-2 bg-zinc-950/80 rounded-2xl border border-zinc-850">
            {[0, 0.5, 1.0, 1.5, 2.0, 3.0].map((val) => (
              <button
                key={val}
                onClick={() => handleGainChange(val)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  gain === val ? 'bg-amber-500 text-black font-bold shadow-md' : 'text-zinc-400 hover:text-white bg-zinc-900/60'
                }`}
              >
                {Math.round(val * 100)}% {val === 1 ? '(Original)' : val === 3 ? '(Máx)' : ''}
              </button>
            ))}
          </div>

          {/* Slider deck */}
          <div className="bg-zinc-950/90 rounded-2xl p-6 border border-zinc-850 text-center">
            <div className="flex items-center justify-center gap-3 mb-4">
              {gain === 0 ? <VolumeX className="w-8 h-8 text-red-400" /> : <Volume2 className="w-8 h-8 text-amber-400" />}
              <span className="text-4xl font-extrabold text-white font-mono">{Math.round(gain * 100)}%</span>
            </div>

            <input
              type="range"
              min={0}
              max={3}
              step={0.05}
              value={gain}
              onChange={(e) => handleGainChange(parseFloat(e.target.value))}
              className="w-full max-w-lg mx-auto h-2.5 bg-zinc-800 rounded-lg cursor-pointer accent-amber-500"
            />
          </div>

          {/* Action buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <button
                onClick={togglePlay}
                className="w-12 h-12 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold flex items-center justify-center shadow-lg cursor-pointer"
              >
                {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
              </button>
              <span className="text-xs text-zinc-400">Previsualizar en tiempo real</span>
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
                Guardar con {Math.round(gain * 100)}% de Volumen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
