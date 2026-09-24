'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Activity,
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  Music,
  Plus,
  Minus,
} from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import {
  calculateTapBpm,
  detectAudioBufferBpm,
  getTempoMarking,
  playMetronomeClick,
  BpmAnalysisResult,
} from '@/lib/audio/bpm-engine';
import { fileToAudioBuffer, getAudioContext } from '@/lib/audio/audio-engine';
import { useI18n } from '@/lib/i18n/context';

export default function BpmFinderPage() {
  const { lang } = useI18n();
  const [activeTab, setActiveTab] = useState<'tap' | 'analyze'>('tap');

  // Tap Tempo state
  const [tapTimestamps, setTapTimestamps] = useState<number[]>([]);
  const [tapBpm, setTapBpm] = useState<number>(120);
  const [tapCount, setTapCount] = useState<number>(0);
  const [isBeating, setIsBeating] = useState<boolean>(false);

  // Metronome state
  const [isMetronomeActive, setIsMetronomeActive] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [timeSignature, setTimeSignature] = useState<number>(4); // beats per measure
  const [currentBeat, setCurrentBeat] = useState<number>(1);
  const metronomeIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // File analysis state
  const [file, setFile] = useState<File | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [analysisResult, setAnalysisResult] = useState<BpmAnalysisResult | null>(null);

  // Tap handler
  const handleTap = useCallback(() => {
    const now = Date.now();
    setTapTimestamps((prev) => {
      // If last tap was over 2.5s ago, reset
      if (prev.length > 0 && now - prev[prev.length - 1] > 2500) {
        return [now];
      }
      const updated = [...prev, now];
      const res = calculateTapBpm(updated);
      if (res.bpm > 0) {
        setTapBpm(Math.round(res.bpm));
        setTapCount(res.count);
      }
      return updated;
    });

    setIsBeating(true);
    setTimeout(() => setIsBeating(false), 120);
  }, []);

  // Keyboard spacebar listener for Tap Tempo
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && activeTab === 'tap' && !(e.target instanceof HTMLInputElement)) {
        e.preventDefault();
        handleTap();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleTap, activeTab]);

  // Metronome scheduler
  useEffect(() => {
    if (metronomeIntervalRef.current) clearInterval(metronomeIntervalRef.current);

    if (isMetronomeActive && tapBpm > 0) {
      const intervalMs = (60 / tapBpm) * 1000;
      let beatCounter = 1;

      metronomeIntervalRef.current = setInterval(() => {
        setCurrentBeat(beatCounter);
        if (!isMuted) {
          try {
            const ctx = getAudioContext();
            playMetronomeClick(ctx, beatCounter === 1, 0.65);
          } catch {
            // Audio context gesture
          }
        }
        beatCounter = beatCounter >= timeSignature ? 1 : beatCounter + 1;
      }, intervalMs);
    } else {
      setCurrentBeat(1);
    }

    return () => {
      if (metronomeIntervalRef.current) clearInterval(metronomeIntervalRef.current);
    };
  }, [isMetronomeActive, tapBpm, timeSignature, isMuted]);

  // File BPM detection
  const handleFileSelect = async (selectedFile: File) => {
    setFile(selectedFile);
    setIsAnalyzing(true);
    setProgress(20);

    try {
      setProgress(40);
      const audioBuffer = await fileToAudioBuffer(selectedFile);
      setProgress(75);
      const result = detectAudioBufferBpm(audioBuffer);
      setProgress(100);
      setAnalysisResult(result);
      setTapBpm(result.bpm);
    } catch (err: unknown) {
      alert(lang === 'es' ? 'Error al analizar el tempo del audio: ' + (err as Error).message : 'Error analyzing audio BPM: ' + (err as Error).message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const tempoInfo = getTempoMarking(tapBpm);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title={lang === 'es' ? 'Detector de BPM y Metrónomo' : 'BPM Finder & Metronome'}
        description={
          lang === 'es'
            ? 'Calcula los beats por minuto pulsando la barra espaciadora, detecta el tempo de canciones y practica con el metrónomo integrado.'
            : 'Detect tempo and BPM from audio files, tap tempo manually with your spacebar, and practice with a visual/audible metronome.'
        }
        category="audio"
        categoryName={lang === 'es' ? 'Herramientas de Audio' : 'Audio Tools'}
        currentToolId="audio-bpm-finder"
      />

      <ProcessingOverlay
        isProcessing={isAnalyzing}
        progress={progress}
        statusText={lang === 'es' ? 'Decodificando ondas y calculando picos de ritmo...' : 'Decoding waveforms and analyzing rhythmic peaks...'}
      />

      <div className="glass-panel rounded-2xl sm:rounded-3xl p-6 sm:p-8 border border-zinc-800 shadow-2xl space-y-6">
        {/* Navigation Tabs */}
        <div className="flex bg-zinc-950/80 p-1.5 rounded-2xl border border-zinc-850 max-w-sm mx-auto">
          <button
            onClick={() => setActiveTab('tap')}
            className={`flex-1 py-2 px-4 rounded-xl text-xs font-bold transition-all cursor-pointer touch-manipulation min-h-[38px] ${
              activeTab === 'tap'
                ? 'bg-amber-500 text-black shadow-md'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            {lang === 'es' ? 'Tap Tempo y Metrónomo' : 'Tap Tempo & Metronome'}
          </button>
          <button
            onClick={() => setActiveTab('analyze')}
            className={`flex-1 py-2 px-4 rounded-xl text-xs font-bold transition-all cursor-pointer touch-manipulation min-h-[38px] ${
              activeTab === 'analyze'
                ? 'bg-amber-500 text-black shadow-md'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            {lang === 'es' ? 'Analizar Archivo' : 'Analyze Audio File'}
          </button>
        </div>

        {activeTab === 'tap' ? (
          <div className="space-y-6 text-center">
            {/* Big BPM Display */}
            <div className="p-8 bg-zinc-950/80 rounded-3xl border border-zinc-850 relative overflow-hidden">
              <div className="text-xs uppercase tracking-widest text-zinc-500 font-semibold mb-2">
                {lang === 'es' ? 'Tempo Actual' : 'Current Tempo'}
              </div>
              <div className="font-mono text-6xl sm:text-8xl font-black text-amber-400 tracking-tight">
                {tapBpm}
              </div>
              <div className="text-sm font-bold text-zinc-300 mt-2">
                BPM • {lang === 'es' ? tempoInfo.es : tempoInfo.en}
              </div>

              {/* Beat pulse indicator dots */}
              <div className="flex justify-center items-center gap-3 mt-6">
                {Array.from({ length: timeSignature }).map((_, idx) => {
                  const beatNum = idx + 1;
                  const isActive = isMetronomeActive && currentBeat === beatNum;
                  return (
                    <div
                      key={beatNum}
                      className={`w-3.5 h-3.5 rounded-full transition-all duration-100 ${
                        isActive
                          ? beatNum === 1
                            ? 'bg-amber-400 scale-125 shadow-lg shadow-amber-500/50'
                            : 'bg-white scale-110'
                          : 'bg-zinc-800'
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            {/* Giant TAP Button */}
            <div className="flex flex-col items-center">
              <button
                onClick={handleTap}
                className={`w-44 h-44 rounded-full border-4 font-black text-2xl tracking-wider transition-all duration-75 cursor-pointer touch-manipulation flex flex-col items-center justify-center gap-1 shadow-2xl ${
                  isBeating
                    ? 'border-amber-400 bg-amber-500 text-black scale-95 shadow-amber-500/40'
                    : 'border-amber-500/40 bg-zinc-900 text-amber-400 hover:border-amber-400 hover:scale-105'
                }`}
              >
                <span>TAP</span>
                <span className="text-[10px] font-normal tracking-normal text-zinc-400">
                  {lang === 'es' ? 'o pulsa ESPACIO' : 'or press SPACE'}
                </span>
              </button>
              <span className="text-xs text-zinc-500 mt-3">
                {tapCount > 1
                  ? (lang === 'es' ? `${tapCount} pulsaciones registradas` : `${tapCount} taps registered`)
                  : (lang === 'es' ? 'Pulsa rítmicamente para calcular BPM' : 'Tap rhythmically to calculate BPM')}
              </span>
            </div>

            {/* Controls: Fine tune and Metronome toggle */}
            <div className="flex flex-wrap items-center justify-center gap-3 p-4 bg-zinc-950/60 rounded-2xl border border-zinc-850 max-w-lg mx-auto">
              <div className="flex items-center gap-1 bg-zinc-900 rounded-xl p-1 border border-zinc-800">
                <button
                  onClick={() => setTapBpm((prev) => Math.max(30, prev - 1))}
                  className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition"
                  aria-label="Decrease BPM"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setTapBpm((prev) => Math.min(300, prev + 1))}
                  className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition"
                  aria-label="Increase BPM"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              {/* Time signature */}
              <select
                value={timeSignature}
                onChange={(e) => setTimeSignature(Number(e.target.value))}
                className="bg-zinc-900 border border-zinc-800 text-zinc-300 text-xs rounded-xl px-3 py-2 font-bold"
              >
                <option value={4}>4/4 Time</option>
                <option value={3}>3/4 Waltz</option>
                <option value={2}>2/4 March</option>
                <option value={6}>6/8 Compound</option>
              </select>

              {/* Metronome Play/Stop button */}
              <button
                onClick={() => setIsMetronomeActive(!isMetronomeActive)}
                className={`px-5 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition cursor-pointer touch-manipulation ${
                  isMetronomeActive
                    ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/25'
                    : 'bg-zinc-900 text-zinc-300 hover:text-white border border-zinc-800'
                }`}
              >
                {isMetronomeActive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {isMetronomeActive ? (lang === 'es' ? 'Detener Metrónomo' : 'Stop Metronome') : (lang === 'es' ? 'Activar Metrónomo' : 'Start Metronome')}
              </button>

              <button
                onClick={() => setIsMuted(!isMuted)}
                className="p-2.5 rounded-xl bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800 transition"
                aria-label="Toggle Metronome Sound"
              >
                {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {!file ? (
              <SmartDropzone
                onFileSelect={handleFileSelect}
                acceptedFormats={['audio/*', '.mp3', '.wav', '.ogg', '.m4a', '.flac']}
                title={lang === 'es' ? 'Arrastra una canción para detectar su BPM' : 'Drop an audio song to detect BPM'}
                subtitle={lang === 'es' ? 'Compatible con MP3, WAV, FLAC, M4A y OGG • 100% en tu navegador' : 'Supports MP3, WAV, FLAC, M4A and OGG • 100% in your browser'}
                icon="audio"
              />
            ) : (
              <div className="p-6 bg-zinc-950/80 rounded-2xl border border-zinc-850 space-y-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center font-bold">
                      <Music className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-white text-sm truncate max-w-xs sm:max-w-md">{file.name}</h3>
                      <p className="text-xs text-zinc-400">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setFile(null);
                      setAnalysisResult(null);
                    }}
                    className="text-xs text-zinc-400 hover:text-white px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800"
                  >
                    {lang === 'es' ? 'Cambiar archivo' : 'Change file'}
                  </button>
                </div>

                {analysisResult && (
                  <div className="text-center p-6 bg-zinc-900/60 rounded-2xl border border-zinc-800 space-y-2">
                    <span className="text-xs text-zinc-500 uppercase tracking-widest block font-bold">
                      {lang === 'es' ? 'Tempo Detectado' : 'Detected Tempo'}
                    </span>
                    <span className="font-mono text-6xl font-black text-amber-400 block">
                      {analysisResult.bpm} <span className="text-2xl font-bold text-zinc-400">BPM</span>
                    </span>
                    <span className="text-sm font-semibold text-white block">
                      {lang === 'es' ? analysisResult.tempoMarkingEs : analysisResult.tempoMarking}
                    </span>
                    <span className="text-xs text-zinc-500 block">
                      {lang === 'es' ? 'Confianza de detección:' : 'Confidence:'} {Math.round(analysisResult.confidence * 100)}%
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
