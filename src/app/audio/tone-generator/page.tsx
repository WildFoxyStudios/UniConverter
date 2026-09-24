'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, Download, Volume2, Activity, Sparkles, Sliders } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import {
  NoiseType,
  WaveType,
  generateNoiseBuffer,
  generateToneBuffer,
  audioBufferToWav,
} from '@/lib/audio/audio-synthesizer';
import { useI18n } from '@/lib/i18n/context';

type SynthMode = 'tone' | 'noise';

interface Preset {
  name: string;
  freq: number;
}

const FREQ_PRESETS: Preset[] = [
  { name: '432 Hz (Verdi Harmony)', freq: 432 },
  { name: '528 Hz (Solfeggio)', freq: 528 },
  { name: '440 Hz (Standard A4)', freq: 440 },
  { name: '100 Hz (Sub Bass)', freq: 100 },
  { name: '1000 Hz (1 kHz Reference)', freq: 1000 },
];

export default function ToneGeneratorPage() {
  const { lang } = useI18n();
  const [mode, setMode] = useState<SynthMode>('tone');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [frequency, setFrequency] = useState<number>(440);
  const [waveType, setWaveType] = useState<WaveType>('sine');
  const [noiseType, setNoiseType] = useState<NoiseType>('white');
  const [volume, setVolume] = useState<number>(0.5);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscRef = useRef<OscillatorNode | null>(null);
  const noiseSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animFrameRef = useRef<number | null>(null);

  const initAudioContext = () => {
    if (!audioCtxRef.current) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const gain = ctx.createGain();
      gain.gain.value = volume;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;

      gain.connect(analyser);
      analyser.connect(ctx.destination);

      audioCtxRef.current = ctx;
      gainNodeRef.current = gain;
      analyserRef.current = analyser;
    }
  };

  const startSound = () => {
    initAudioContext();
    const ctx = audioCtxRef.current;
    const gain = gainNodeRef.current;
    if (!ctx || !gain) return;

    if (ctx.state === 'suspended') {
      ctx.resume();
    }

    if (mode === 'tone') {
      const osc = ctx.createOscillator();
      osc.type = waveType;
      osc.frequency.setValueAtTime(frequency, ctx.currentTime);
      osc.connect(gain);
      osc.start();
      oscRef.current = osc;
    } else {
      const buffer = generateNoiseBuffer(ctx, noiseType, 5);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.connect(gain);
      source.start();
      noiseSourceRef.current = source;
    }

    setIsPlaying(true);
    drawVisualizer();
  };

  const stopSound = () => {
    if (oscRef.current) {
      try {
        oscRef.current.stop();
        oscRef.current.disconnect();
      } catch {}
      oscRef.current = null;
    }
    if (noiseSourceRef.current) {
      try {
        noiseSourceRef.current.stop();
        noiseSourceRef.current.disconnect();
      } catch {}
      noiseSourceRef.current = null;
    }
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
    }
    setIsPlaying(false);
  };

  const togglePlayback = () => {
    if (isPlaying) {
      stopSound();
    } else {
      startSound();
    }
  };

  useEffect(() => {
    if (gainNodeRef.current && audioCtxRef.current) {
      gainNodeRef.current.gain.setValueAtTime(volume, audioCtxRef.current.currentTime);
    }
  }, [volume]);

  useEffect(() => {
    if (oscRef.current && audioCtxRef.current && mode === 'tone') {
      oscRef.current.frequency.setValueAtTime(frequency, audioCtxRef.current.currentTime);
      oscRef.current.type = waveType;
    }
  }, [frequency, waveType, mode]);

  useEffect(() => {
    if (isPlaying) {
      stopSound();
      startSound();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, noiseType]);

  const drawVisualizer = () => {
    const canvas = canvasRef.current;
    const analyser = analyserRef.current;
    if (!canvas || !analyser) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const render = () => {
      animFrameRef.current = requestAnimationFrame(render);
      analyser.getByteTimeDomainData(dataArray);

      ctx.fillStyle = '#09090b';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.lineWidth = 2;
      ctx.strokeStyle = '#818cf8';
      ctx.beginPath();

      const sliceWidth = (canvas.width * 1.0) / bufferLength;
      let x = 0;

      for (let i = 0; i < bufferLength; i++) {
        const v = dataArray[i] / 128.0;
        const y = (v * canvas.height) / 2;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
        x += sliceWidth;
      }

      ctx.lineTo(canvas.width, canvas.height / 2);
      ctx.stroke();
    };

    render();
  };

  useEffect(() => {
    return () => {
      stopSound();
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  const handleExportWav = () => {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const offlineCtx = new AudioCtx();
    const duration = 10; // 10 seconds audio sample
    let buffer: AudioBuffer;

    if (mode === 'tone') {
      buffer = generateToneBuffer(offlineCtx, frequency, waveType, duration);
    } else {
      buffer = generateNoiseBuffer(offlineCtx, noiseType, duration);
    }

    const wavBlob = audioBufferToWav(buffer);
    const url = URL.createObjectURL(wavBlob);
    const a = document.createElement('a');
    a.href = url;
    const name = mode === 'tone' ? `tone_${frequency}Hz_${waveType}` : `noise_${noiseType}`;
    a.download = `uniconverter_${name}.wav`;
    a.click();
    URL.revokeObjectURL(url);
    offlineCtx.close().catch(() => {});
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title={lang === 'es' ? 'Generador de Tonos y Ruido Blanco' : 'Tone & White Noise Generator'}
        description={
          lang === 'es'
            ? 'Genera ondas de frecuencia pura (Hz) y ruido blanco, rosa o marrón para concentración, meditación o pruebas de sonido con exportación a WAV.'
            : 'Synthesize pure frequencies (Hz), white, pink, and brown noise in real time, and export directly to uncompressed WAV.'
        }
        category="audio"
        categoryName={lang === 'es' ? 'Audio' : 'Audio'}
        currentToolId="tone-generator"
      />

      {/* Mode Selector */}
      <div className="flex items-center justify-center gap-3 mb-8">
        <button
          onClick={() => setMode('tone')}
          className={`px-6 py-2.5 rounded-2xl text-sm font-bold transition cursor-pointer ${
            mode === 'tone'
              ? 'bg-amber-600 text-white shadow-lg shadow-amber-600/25 scale-105'
              : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800'
          }`}
        >
          {lang === 'es' ? 'Frecuencia Pura (Hz)' : 'Pure Tone (Hz)'}
        </button>
        <button
          onClick={() => setMode('noise')}
          className={`px-6 py-2.5 rounded-2xl text-sm font-bold transition cursor-pointer ${
            mode === 'noise'
              ? 'bg-amber-600 text-white shadow-lg shadow-amber-600/25 scale-105'
              : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800'
          }`}
        >
          {lang === 'es' ? 'Generador de Ruido' : 'Noise Generator'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start animate-in fade-in duration-200">
        {/* Oscilloscope Visualizer & Main Play Button */}
        <div className="lg:col-span-7 flex flex-col items-center">
          <div className="border border-zinc-800 rounded-3xl overflow-hidden bg-zinc-950 shadow-2xl p-4 w-full flex flex-col items-center">
            <canvas ref={canvasRef} width={600} height={240} className="w-full h-44 rounded-2xl bg-zinc-950" />

            <div className="mt-4 flex items-center justify-between w-full px-2">
              <div className="text-xs font-mono text-zinc-400">
                {mode === 'tone' ? `${frequency} Hz • ${waveType.toUpperCase()}` : `${noiseType.toUpperCase()} NOISE`}
              </div>

              <div className="flex items-center gap-2 text-xs text-zinc-400">
                <Volume2 className="w-4 h-4 text-amber-400" />
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={volume}
                  onChange={(e) => setVolume(parseFloat(e.target.value))}
                  className="w-24 accent-amber-500 cursor-pointer"
                />
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
            <button
              onClick={togglePlayback}
              className={`flex items-center gap-2.5 px-8 py-3.5 rounded-2xl text-sm font-bold shadow-xl transition cursor-pointer ${
                isPlaying
                  ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-600/30'
                  : 'bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white shadow-amber-600/30'
              }`}
            >
              {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 fill-white" />}
              <span>{isPlaying ? (lang === 'es' ? 'Detener Sonido' : 'Stop Sound') : (lang === 'es' ? 'Reproducir Sonido' : 'Play Sound')}</span>
            </button>

            <button
              onClick={handleExportWav}
              className="flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-zinc-850 hover:bg-zinc-800 text-white text-sm font-bold border border-zinc-700 transition cursor-pointer"
            >
              <Download className="w-4 h-4 text-amber-400" />
              <span>{lang === 'es' ? 'Exportar a WAV' : 'Export to WAV'}</span>
            </button>
          </div>
        </div>

        {/* Controls Configuration */}
        <div className="lg:col-span-5 space-y-6 bg-zinc-900/60 border border-zinc-800 p-6 rounded-3xl backdrop-blur-xl">
          {mode === 'tone' && (
            <>
              {/* Frequency slider & direct numeric input */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                    {lang === 'es' ? 'Frecuencia' : 'Frequency'}
                  </label>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min="20"
                      max="20000"
                      value={frequency}
                      onChange={(e) => setFrequency(Number(e.target.value))}
                      className="w-20 px-2 py-1 bg-zinc-950 border border-zinc-800 rounded-lg text-white font-mono text-xs text-right"
                    />
                    <span className="text-xs text-zinc-400 font-mono">Hz</span>
                  </div>
                </div>

                <input
                  type="range"
                  min="20"
                  max="5000"
                  value={frequency}
                  onChange={(e) => setFrequency(Number(e.target.value))}
                  className="w-full accent-amber-500 cursor-pointer"
                />
              </div>

              {/* Waveform Selector */}
              <div>
                <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2 block">
                  {lang === 'es' ? 'Tipo de Onda' : 'Waveform'}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['sine', 'square', 'sawtooth', 'triangle'] as const).map((w) => (
                    <button
                      key={w}
                      onClick={() => setWaveType(w)}
                      className={`py-2 text-xs font-bold rounded-xl uppercase transition cursor-pointer ${
                        waveType === w ? 'bg-amber-600 text-white' : 'bg-zinc-800 text-zinc-400'
                      }`}
                    >
                      {w}
                    </button>
                  ))}
                </div>
              </div>

              {/* Presets */}
              <div>
                <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2 block">
                  {lang === 'es' ? 'Presets Famosos' : 'Famous Presets'}
                </label>
                <div className="space-y-1.5">
                  {FREQ_PRESETS.map((p, i) => (
                    <button
                      key={i}
                      onClick={() => setFrequency(p.freq)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition cursor-pointer ${
                        frequency === p.freq ? 'bg-amber-600/20 text-amber-300 border border-amber-500/40' : 'bg-zinc-950 text-zinc-300 hover:bg-zinc-850'
                      }`}
                    >
                      <span>{p.name}</span>
                      <span className="font-mono text-zinc-400">{p.freq} Hz</span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {mode === 'noise' && (
            <div className="space-y-4">
              <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2 block">
                {lang === 'es' ? 'Color del Ruido' : 'Noise Color'}
              </label>

              <div className="space-y-2">
                <button
                  onClick={() => setNoiseType('white')}
                  className={`w-full p-4 rounded-2xl text-left border transition cursor-pointer ${
                    noiseType === 'white'
                      ? 'bg-zinc-800 border-white text-white'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                  }`}
                >
                  <div className="font-bold text-sm text-white">White Noise (Ruido Blanco)</div>
                  <div className="text-xs text-zinc-400 mt-1">
                    {lang === 'es'
                      ? 'Misma energía en todas las frecuencias. Ideal para bloquear ruidos molestos.'
                      : 'Equal energy across all frequencies. Great for masking background noise.'}
                  </div>
                </button>

                <button
                  onClick={() => setNoiseType('pink')}
                  className={`w-full p-4 rounded-2xl text-left border transition cursor-pointer ${
                    noiseType === 'pink'
                      ? 'bg-pink-950/40 border-pink-500 text-white'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                  }`}
                >
                  <div className="font-bold text-sm text-pink-300">Pink Noise (Ruido Rosa)</div>
                  <div className="text-xs text-zinc-400 mt-1">
                    {lang === 'es'
                      ? 'Sonido más suave y natural (lluvia, viento). Excelente para concentración.'
                      : 'Balanced, deeper profile like rainfall. Ideal for deep focus and study.'}
                  </div>
                </button>

                <button
                  onClick={() => setNoiseType('brown')}
                  className={`w-full p-4 rounded-2xl text-left border transition cursor-pointer ${
                    noiseType === 'brown'
                      ? 'bg-amber-950/40 border-amber-600 text-white'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                  }`}
                >
                  <div className="font-bold text-sm text-amber-400">Brown Noise (Ruido Marrón)</div>
                  <div className="text-xs text-zinc-400 mt-1">
                    {lang === 'es'
                      ? 'Frecuencias bajas y profundas (retumbar de cascada). Muy relajante.'
                      : 'Deep, warm rumble like waterfalls. Perfect for sleep and relaxation.'}
                  </div>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
