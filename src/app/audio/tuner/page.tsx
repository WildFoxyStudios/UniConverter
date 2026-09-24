'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Mic, Activity, Clock, Play, Pause, RefreshCw, Volume2, Sparkles } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import {
  autoCorrelate,
  frequencyToNote,
  playMetronomeTick,
} from '@/lib/audio/audio-tuner-engine';
import { useI18n } from '@/lib/i18n/context';

export default function TunerAndMetronomePage() {
  const { lang } = useI18n();
  const [activeTab, setActiveTab] = useState<'tuner' | 'metronome'>('tuner');

  // Tuner states
  const [isListening, setIsListening] = useState<boolean>(false);
  const [detectedNote, setDetectedNote] = useState<string>('--');
  const [detectedOctave, setDetectedOctave] = useState<number | null>(null);
  const [detectedFreq, setDetectedFreq] = useState<number>(0);
  const [detectedCents, setDetectedCents] = useState<number>(0);
  const [inTune, setInTune] = useState<boolean>(false);

  const tunerAudioCtxRef = useRef<AudioContext | null>(null);
  const tunerStreamRef = useRef<MediaStream | null>(null);
  const tunerAnalyserRef = useRef<AnalyserNode | null>(null);
  const tunerAnimRef = useRef<number | null>(null);

  // Metronome states
  const [bpm, setBpm] = useState<number>(120);
  const [timeSig, setTimeSig] = useState<number>(4); // beats per measure
  const [isMetronomePlaying, setIsMetronomePlaying] = useState<boolean>(false);
  const [currentBeat, setCurrentBeat] = useState<number>(0);

  const metroAudioCtxRef = useRef<AudioContext | null>(null);
  const nextNoteTimeRef = useRef<number>(0);
  const timerIdRef = useRef<number | null>(null);
  const tapTimesRef = useRef<number[]>([]);

  // Tuner loop
  const updatePitch = useCallback(() => {
    if (!tunerAnalyserRef.current || !tunerAudioCtxRef.current) return;
    const analyser = tunerAnalyserRef.current;
    const sampleRate = tunerAudioCtxRef.current.sampleRate;
    const buf = new Float32Array(analyser.fftSize);
    analyser.getFloatTimeDomainData(buf);

    const { freq, clarity } = autoCorrelate(buf, sampleRate);

    if (freq !== -1 && clarity > 0.85 && freq >= 30 && freq <= 3000) {
      const { note, octave, cents, inTune: tuned } = frequencyToNote(freq);
      setDetectedNote(note);
      setDetectedOctave(octave);
      setDetectedFreq(Math.round(freq * 10) / 10);
      setDetectedCents(cents);
      setInTune(tuned);
    }

    tunerAnimRef.current = requestAnimationFrame(updatePitch);
  }, []);

  const startTuner = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      source.connect(analyser);

      tunerAudioCtxRef.current = ctx;
      tunerStreamRef.current = stream;
      tunerAnalyserRef.current = analyser;
      setIsListening(true);
      tunerAnimRef.current = requestAnimationFrame(updatePitch);
    } catch (err) {
      console.error(err);
      alert(lang === 'es' ? 'No se pudo acceder al micrófono.' : 'Could not access microphone.');
    }
  };

  const stopTuner = () => {
    if (tunerAnimRef.current) {
      cancelAnimationFrame(tunerAnimRef.current);
    }
    if (tunerStreamRef.current) {
      tunerStreamRef.current.getTracks().forEach((track) => track.stop());
      tunerStreamRef.current = null;
    }
    if (tunerAudioCtxRef.current) {
      tunerAudioCtxRef.current.close().catch(() => {});
      tunerAudioCtxRef.current = null;
    }
    setIsListening(false);
    setDetectedNote('--');
    setDetectedFreq(0);
    setDetectedCents(0);
    setInTune(false);
  };

  useEffect(() => {
    return () => {
      stopTuner();
      stopMetronome();
    };
  }, []);

  // Metronome scheduler loop
  const scheduleMetronome = useCallback(() => {
    if (!metroAudioCtxRef.current) return;
    const ctx = metroAudioCtxRef.current;

    while (nextNoteTimeRef.current < ctx.currentTime + 0.1) {
      setCurrentBeat((prev) => {
        const nextBeat = (prev + 1) % timeSig;
        playMetronomeTick(ctx, nextNoteTimeRef.current, nextBeat === 0);
        return nextBeat;
      });

      const secondsPerBeat = 60.0 / bpm;
      nextNoteTimeRef.current += secondsPerBeat;
    }

    timerIdRef.current = window.setTimeout(scheduleMetronome, 25);
  }, [bpm, timeSig]);

  const startMetronome = () => {
    if (!metroAudioCtxRef.current) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      metroAudioCtxRef.current = new AudioCtx();
    }
    const ctx = metroAudioCtxRef.current;
    if (ctx.state === 'suspended') {
      ctx.resume();
    }

    setCurrentBeat(0);
    nextNoteTimeRef.current = ctx.currentTime;
    setIsMetronomePlaying(true);
    scheduleMetronome();
  };

  const stopMetronome = () => {
    if (timerIdRef.current) {
      clearTimeout(timerIdRef.current);
      timerIdRef.current = null;
    }
    setIsMetronomePlaying(false);
    setCurrentBeat(0);
  };

  const handleTapTempo = () => {
    const now = performance.now();
    const taps = tapTimesRef.current;
    taps.push(now);

    if (taps.length > 4) {
      taps.shift();
    }

    if (taps.length >= 2) {
      const intervals: number[] = [];
      for (let i = 1; i < taps.length; i++) {
        intervals.push(taps[i] - taps[i - 1]);
      }
      const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
      const calculatedBpm = Math.round(60000 / avgInterval);
      if (calculatedBpm >= 30 && calculatedBpm <= 280) {
        setBpm(calculatedBpm);
      }
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title={lang === 'es' ? 'Afinador de Instrumentos y Metrónomo' : 'Instrument Tuner & Metronome'}
        description={
          lang === 'es'
            ? 'Afinador cromático por micrófono con detección de nota y cents en tiempo real, y metrónomo de precisión acústica.'
            : 'Chromatic microphone instrument tuner with real-time cents meter and high-precision audio metronome.'
        }
        category="audio"
        categoryName={lang === 'es' ? 'Audio' : 'Audio'}
        currentToolId="tuner"
      />

      {/* Tabs */}
      <div className="flex items-center justify-center gap-3 mb-8">
        <button
          onClick={() => {
            stopMetronome();
            setActiveTab('tuner');
          }}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-2xl text-sm font-bold transition cursor-pointer ${
            activeTab === 'tuner'
              ? 'bg-amber-600 text-white shadow-lg shadow-amber-600/25 scale-105'
              : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800'
          }`}
        >
          <Mic className="w-4 h-4" />
          <span>{lang === 'es' ? 'Afinador Cromático' : 'Chromatic Tuner'}</span>
        </button>

        <button
          onClick={() => {
            stopTuner();
            setActiveTab('metronome');
          }}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-2xl text-sm font-bold transition cursor-pointer ${
            activeTab === 'metronome'
              ? 'bg-amber-600 text-white shadow-lg shadow-amber-600/25 scale-105'
              : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800'
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>{lang === 'es' ? 'Metrónomo' : 'Metronome'}</span>
        </button>
      </div>

      {activeTab === 'tuner' && (
        <div className="p-8 bg-zinc-900/60 border border-zinc-800 rounded-3xl backdrop-blur-xl flex flex-col items-center animate-in fade-in duration-200">
          {/* Note Center Display */}
          <div className="relative my-6 flex flex-col items-center justify-center">
            <div
              className={`w-44 h-44 rounded-full border-4 flex flex-col items-center justify-center transition-all duration-150 shadow-2xl ${
                inTune
                  ? 'border-emerald-500 bg-emerald-950/30 text-emerald-400 shadow-emerald-500/25 scale-105'
                  : isListening
                  ? 'border-amber-500/80 bg-zinc-950 text-white'
                  : 'border-zinc-800 bg-zinc-950 text-zinc-600'
              }`}
            >
              <span className="text-6xl font-black tracking-tighter leading-none">{detectedNote}</span>
              {detectedOctave !== null && (
                <span className="text-sm font-bold text-zinc-400 mt-1">{detectedOctave}</span>
              )}
            </div>

            {/* In tune badge */}
            {inTune && (
              <div className="absolute -bottom-3 px-3 py-1 bg-emerald-500 text-zinc-950 font-black text-xs uppercase tracking-wider rounded-full shadow-lg animate-bounce">
                {lang === 'es' ? '¡Afinado!' : 'In Tune!'}
              </div>
            )}
          </div>

          {/* Cents meter bar */}
          <div className="w-full max-w-md my-4 space-y-2">
            <div className="flex justify-between text-xs font-mono text-zinc-400 px-1">
              <span>-50♭</span>
              <span className="text-white font-bold">{detectedCents > 0 ? `+${detectedCents}` : detectedCents} cents</span>
              <span>+50♯</span>
            </div>

            <div className="relative h-4 bg-zinc-950 border border-zinc-800 rounded-full overflow-hidden p-0.5">
              {/* Center target indicator */}
              <div className="absolute top-0 bottom-0 left-1/2 w-1 -ml-0.5 bg-emerald-500 z-10" />

              {/* Moving needle indicator */}
              <div
                className={`h-full w-3 rounded-full transition-all duration-100 ${
                  inTune ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
                style={{
                  marginLeft: `${Math.max(0, Math.min(95, ((detectedCents + 50) / 100) * 100))}%`,
                }}
              />
            </div>

            <div className="text-center font-mono text-xs text-zinc-400 pt-1">
              {detectedFreq > 0 ? `${detectedFreq} Hz` : '-- Hz'}
            </div>
          </div>

          {/* Start/Stop Button */}
          <div className="mt-4">
            {isListening ? (
              <button
                onClick={stopTuner}
                className="px-8 py-3.5 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm shadow-xl shadow-rose-600/30 transition cursor-pointer"
              >
                {lang === 'es' ? 'Detener Micrófono' : 'Stop Microphone'}
              </button>
            ) : (
              <button
                onClick={startTuner}
                className="flex items-center gap-2 px-8 py-3.5 rounded-2xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-sm shadow-xl shadow-amber-600/30 transition cursor-pointer"
              >
                <Mic className="w-4 h-4" />
                <span>{lang === 'es' ? 'Activar Afinador' : 'Start Tuner'}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {activeTab === 'metronome' && (
        <div className="p-8 bg-zinc-900/60 border border-zinc-800 rounded-3xl backdrop-blur-xl flex flex-col items-center animate-in fade-in duration-200 space-y-6">
          {/* Visual Beat Indicator Dots */}
          <div className="flex items-center gap-3">
            {Array.from({ length: timeSig }).map((_, i) => (
              <div
                key={i}
                className={`w-6 h-6 rounded-full transition-all duration-100 ${
                  isMetronomePlaying && currentBeat === i
                    ? i === 0
                      ? 'bg-amber-400 scale-125 shadow-lg shadow-amber-500/50'
                      : 'bg-white scale-110 shadow-md'
                    : 'bg-zinc-800 border border-zinc-700'
                }`}
              />
            ))}
          </div>

          {/* BPM Large Readout */}
          <div className="flex flex-col items-center">
            <span className="text-7xl font-black text-white font-mono">{bpm}</span>
            <span className="text-xs uppercase tracking-widest text-zinc-400 font-bold mt-1">BPM</span>
          </div>

          {/* BPM Slider & Steppers */}
          <div className="w-full max-w-sm space-y-3">
            <input
              type="range"
              min="30"
              max="280"
              value={bpm}
              onChange={(e) => setBpm(Number(e.target.value))}
              className="w-full accent-amber-500 cursor-pointer"
            />

            <div className="flex items-center justify-between gap-2">
              <button
                onClick={() => setBpm((p) => Math.max(30, p - 5))}
                className="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-750 text-xs font-bold text-white transition cursor-pointer"
              >
                -5
              </button>
              <button
                onClick={() => setBpm((p) => Math.max(30, p - 1))}
                className="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-750 text-xs font-bold text-white transition cursor-pointer"
              >
                -1
              </button>

              <button
                onClick={handleTapTempo}
                className="px-5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white shadow-md transition cursor-pointer"
              >
                TAP TEMPO
              </button>

              <button
                onClick={() => setBpm((p) => Math.min(280, p + 1))}
                className="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-750 text-xs font-bold text-white transition cursor-pointer"
              >
                +1
              </button>
              <button
                onClick={() => setBpm((p) => Math.min(280, p + 5))}
                className="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-750 text-xs font-bold text-white transition cursor-pointer"
              >
                +5
              </button>
            </div>
          </div>

          {/* Time Signature selector */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-zinc-400 font-medium">
              {lang === 'es' ? 'Compás:' : 'Time Signature:'}
            </span>
            {[2, 3, 4, 6].map((ts) => (
              <button
                key={ts}
                onClick={() => setTimeSig(ts)}
                className={`px-3 py-1 rounded-xl text-xs font-bold transition cursor-pointer ${
                  timeSig === ts ? 'bg-amber-600 text-white' : 'bg-zinc-800 text-zinc-400'
                }`}
              >
                {ts}/4
              </button>
            ))}
          </div>

          {/* Play / Stop Metronome */}
          <button
            onClick={() => (isMetronomePlaying ? stopMetronome() : startMetronome())}
            className={`flex items-center gap-2 px-10 py-3.5 rounded-2xl font-bold text-sm shadow-xl transition cursor-pointer ${
              isMetronomePlaying
                ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-600/30'
                : 'bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white shadow-amber-600/30'
            }`}
          >
            {isMetronomePlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 fill-white" />}
            <span>{isMetronomePlaying ? (lang === 'es' ? 'Detener' : 'Stop') : (lang === 'es' ? 'Iniciar Metrónomo' : 'Start Metronome')}</span>
          </button>
        </div>
      )}
    </div>
  );
}
