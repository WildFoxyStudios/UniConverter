'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Sliders, Play, Pause, RotateCcw, Volume2, Sparkles, Check } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import {
  fileToAudioBuffer,
  audioBufferToWav,
  renderEqualizer,
  getAudioContext,
  EQ_FREQUENCIES,
  EQ_PRESETS,
  formatTime,
} from '@/lib/audio/audio-engine';
import { notifyFailure } from '@/lib/ui/notify';

export default function AudioEqualizerPage() {
  const [file, setFile] = useState<File | null>(null);
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const [gains, setGains] = useState<number[]>([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  const [activePreset, setActivePreset] = useState<string>('Plano');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [customPresets, setCustomPresets] = useState<Record<string, number[]>>({});
  const [isSavingPreset, setIsSavingPreset] = useState<boolean>(false);
  const [newPresetName, setNewPresetName] = useState<string>('');

  // Load custom presets from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem('uniconverter_eq_custom_presets');
      if (stored) {
        setCustomPresets(JSON.parse(stored));
      }
    } catch {
      // ignore
    }
  }, []);

  const saveCurrentCustomPreset = () => {
    const trimmed = newPresetName.trim();
    if (!trimmed) return;
    const updated = { ...customPresets, [trimmed]: [...gains] };
    setCustomPresets(updated);
    try {
      localStorage.setItem('uniconverter_eq_custom_presets', JSON.stringify(updated));
    } catch {
      // ignore
    }
    setActivePreset(trimmed);
    setNewPresetName('');
    setIsSavingPreset(false);
  };

  const deleteCustomPreset = (name: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = { ...customPresets };
    delete updated[name];
    setCustomPresets(updated);
    try {
      localStorage.setItem('uniconverter_eq_custom_presets', JSON.stringify(updated));
    } catch {
      // ignore
    }
    if (activePreset === name) {
      handlePresetSelect('Plano');
    }
  };

  // Processing state
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);

  // Web Audio nodes for live playback
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const filtersRef = useRef<BiquadFilterNode[]>([]);
  const startTimeRef = useRef<number>(0);
  const pausedAtRef = useRef<number>(0);
  const animFrameRef = useRef<number | null>(null);

  const handleFileSelect = async (selectedFile: File) => {
    setFile(selectedFile);
    setIsProcessing(true);
    setProgress(30);

    try {
      const buffer = await fileToAudioBuffer(selectedFile);
      setAudioBuffer(buffer);
      setProgress(100);
    } catch (err: unknown) {
      notifyFailure('No se pudo leer el audio.', 'Could not read the audio file.', err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePresetSelect = (presetName: string) => {
    setActivePreset(presetName);
    const presetGains = customPresets[presetName] || EQ_PRESETS[presetName] || [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    setGains([...presetGains]);

    // Update live filters if playing
    filtersRef.current.forEach((filter, idx) => {
      if (filter) {
        filter.gain.setValueAtTime(presetGains[idx], getAudioContext().currentTime);
      }
    });
  };

  const handleGainChange = (index: number, val: number) => {
    const updated = [...gains];
    updated[index] = val;
    setGains(updated);
    setActivePreset('Personalizado');

    // Update live filter
    if (filtersRef.current[index]) {
      filtersRef.current[index].gain.setValueAtTime(val, getAudioContext().currentTime);
    }
  };

  const stopPlayback = useCallback(() => {
    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.stop();
        sourceNodeRef.current.disconnect();
      } catch {
        // ignore
      }
      sourceNodeRef.current = null;
    }
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    setIsPlaying(false);
  }, []);

  const startPlayback = useCallback(() => {
    if (!audioBuffer) return;
    stopPlayback();
    const ctx = getAudioContext();

    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;

    // Create 10 biquad filters chain
    const filters: BiquadFilterNode[] = EQ_FREQUENCIES.map((freq, idx) => {
      const filter = ctx.createBiquadFilter();
      if (idx === 0) {
        filter.type = 'lowshelf';
      } else if (idx === EQ_FREQUENCIES.length - 1) {
        filter.type = 'highshelf';
      } else {
        filter.type = 'peaking';
        filter.Q.value = 1.4;
      }
      filter.frequency.value = freq;
      filter.gain.value = gains[idx];
      return filter;
    });

    filtersRef.current = filters;

    // Connect source -> filter0 -> filter1 ... -> ctx.destination
    let lastNode: AudioNode = source;
    filters.forEach((filter) => {
      lastNode.connect(filter);
      lastNode = filter;
    });
    lastNode.connect(ctx.destination);

    const offset = pausedAtRef.current >= audioBuffer.duration ? 0 : pausedAtRef.current;
    source.start(0, offset);
    sourceNodeRef.current = source;
    startTimeRef.current = ctx.currentTime - offset;
    setIsPlaying(true);

    const updateLoop = () => {
      const now = ctx.currentTime - startTimeRef.current;
      if (now >= audioBuffer.duration) {
        stopPlayback();
        pausedAtRef.current = 0;
        setCurrentTime(0);
        return;
      }
      setCurrentTime(now);
      animFrameRef.current = requestAnimationFrame(updateLoop);
    };
    animFrameRef.current = requestAnimationFrame(updateLoop);

    source.onended = () => {
      stopPlayback();
    };
  }, [audioBuffer, gains, stopPlayback]);

  const togglePlay = () => {
    if (isPlaying) {
      pausedAtRef.current = currentTime;
      stopPlayback();
    } else {
      startPlayback();
    }
  };

  const handleExport = async () => {
    if (!audioBuffer || !file) return;
    stopPlayback();
    setIsProcessing(true);
    setProgress(40);

    try {
      const bands = EQ_FREQUENCIES.map((freq, idx) => ({ freq, gain: gains[idx] }));
      const renderedBuffer = await renderEqualizer(audioBuffer, bands);
      setProgress(80);
      const wavBlob = audioBufferToWav(renderedBuffer);
      setProgress(100);
      setResultBlob(wavBlob);
    } catch (err: unknown) {
      notifyFailure('No se pudo exportar el audio ecualizado.', 'Could not export the equalized audio.', err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    stopPlayback();
    setFile(null);
    setAudioBuffer(null);
    setResultBlob(null);
    setProgress(0);
    setGains([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    setActivePreset('Plano');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title="Ecualizador de Audio (10 Bandas)"
        description="Ajusta frecuencias graves, medias y agudas con curvas preconfiguradas y renderizado de estudio."
        category="audio"
        categoryName="Herramientas de Audio"
        currentToolId="audio-equalizer"
      />

      <ProcessingOverlay
        isProcessing={isProcessing}
        progress={progress}
        statusText="Aplicando curvas Biquad y renderizando a WAV..."
      />

      {resultBlob && file ? (
        <ExportPanel
          resultBlob={resultBlob}
          fileName={`ecualizado_${file.name.replace(/\.[^/.]+$/, '')}.wav`}
          fileType="audio"
          originalSize={file.size}
          onReset={handleReset}
          suggestedTools={['audio-cutter', 'audio-volume', 'audio-speed']}
        />
      ) : !audioBuffer ? (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            onFileSelected={handleFileSelect}
            acceptedExtensions="audio/*,.mp3,.wav,.ogg,.aac,.flac,.m4a"
            title={{ es: 'Selecciona o arrastra una canción para ecualizar', en: 'Choose or drop a song to equalize' }}
            subtitle={{ es: 'Compatible con MP3, WAV, M4A, FLAC y OGG', en: 'MP3, WAV, M4A, FLAC and OGG' }}
            icon="audio"
          />
        </div>
      ) : (
        <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-zinc-800 shadow-2xl space-y-6">
          {/* Preset Buttons Bar */}
          <div className="flex flex-col gap-2 p-3 bg-zinc-950/80 rounded-2xl border border-zinc-850">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-zinc-400">Presets de Estudio ({Object.keys(EQ_PRESETS).length}):</span>
              <button
                onClick={() => setIsSavingPreset(!isSavingPreset)}
                className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-300 border border-indigo-500/40 transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3 h-3" />
                <span>Guardar Ajuste Actual</span>
              </button>
            </div>

            {/* Save Custom Preset Input */}
            {isSavingPreset && (
              <div className="flex items-center gap-2 p-2 bg-zinc-900/90 rounded-xl border border-indigo-500/50 animate-in fade-in duration-150">
                <input
                  type="text"
                  placeholder="Nombre de tu preset (ej. Mis Graves Suaves)..."
                  value={newPresetName}
                  onChange={(e) => setNewPresetName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && saveCurrentCustomPreset()}
                  className="flex-1 px-3 py-1.5 rounded-lg bg-zinc-950 border border-zinc-750 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
                />
                <button
                  onClick={saveCurrentCustomPreset}
                  disabled={!newPresetName.trim()}
                  className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-xs cursor-pointer"
                >
                  Guardar
                </button>
                <button
                  onClick={() => setIsSavingPreset(false)}
                  className="px-2.5 py-1.5 rounded-lg bg-zinc-800 text-zinc-400 hover:text-white text-xs cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            )}

            {/* Presets pills */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {Object.keys(EQ_PRESETS).map((p) => (
                <button
                  key={p}
                  onClick={() => handlePresetSelect(p)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    activePreset === p
                      ? 'bg-amber-500 text-black shadow-md font-bold'
                      : 'text-zinc-400 hover:text-white bg-zinc-900/80 hover:bg-zinc-800'
                  }`}
                >
                  {p}
                </button>
              ))}

              {/* Custom Presets */}
              {Object.keys(customPresets).map((p) => (
                <div
                  key={`custom-${p}`}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-semibold transition-all border ${
                    activePreset === p
                      ? 'bg-indigo-600 text-white border-indigo-400 shadow-md'
                      : 'text-indigo-300 bg-indigo-950/40 border-indigo-800/60 hover:bg-indigo-900/50'
                  }`}
                >
                  <button
                    onClick={() => handlePresetSelect(p)}
                    className="cursor-pointer"
                  >
                    ★ {p}
                  </button>
                  <button
                    onClick={(e) => deleteCustomPreset(p, e)}
                    className="p-0.5 hover:text-rose-400 cursor-pointer ml-1"
                    title="Eliminar preset"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* 10 Band Vertical Sliders Deck */}
          <div className="bg-zinc-950/90 rounded-2xl p-6 border border-zinc-850 shadow-inner">
            <div className="grid grid-cols-5 sm:grid-cols-10 gap-3 items-center">
              {EQ_FREQUENCIES.map((freq, idx) => {
                const label = freq >= 1000 ? `${freq / 1000}k` : `${freq}`;
                const val = gains[idx];

                return (
                  <div key={freq} className="flex flex-col items-center gap-2">
                    <span className="text-[11px] font-mono font-bold text-amber-400">
                      {val > 0 ? `+${val}` : val}dB
                    </span>

                    {/* Vertical Slider track */}
                    <div className="h-44 flex items-center justify-center py-2">
                      <input
                        type="range"
                        min={-12}
                        max={12}
                        step={1}
                        value={val}
                        onChange={(e) => handleGainChange(idx, parseInt(e.target.value, 10))}
                        className="h-36 -rotate-90 w-36 cursor-pointer accent-amber-500"
                      />
                    </div>

                    <span className="text-xs font-bold text-zinc-300 font-mono">{label}Hz</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Playback & Actions */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <button
                onClick={togglePlay}
                className="w-12 h-12 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold flex items-center justify-center shadow-lg transition-transform active:scale-95 cursor-pointer"
              >
                {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
              </button>
              <div className="font-mono text-sm">
                <span className="text-white font-bold">{formatTime(currentTime)}</span>
                <span className="text-zinc-500"> / {formatTime(audioBuffer.duration)}</span>
              </div>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <button
                onClick={handleReset}
                className="flex-1 sm:flex-none px-5 py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-800 text-sm font-medium transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Cambiar Audio
              </button>

              <button
                onClick={handleExport}
                className="flex-1 sm:flex-none px-8 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Sliders className="w-4 h-4" />
                Guardar con Ecualización
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
