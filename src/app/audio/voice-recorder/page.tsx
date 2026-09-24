'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Mic,
  Square,
  Play,
  Pause,
  Download,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Volume2,
  FileAudio,
} from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { formatTime, fileToAudioBuffer, audioBufferToWav } from '@/lib/audio/audio-engine';
import { useI18n } from '@/lib/i18n/context';
import confetti from 'canvas-confetti';

export default function VoiceRecorderPage() {
  const { lang } = useI18n();
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [recordedUrl, setRecordedUrl] = useState('');
  const [wavUrl, setWavUrl] = useState<string | null>(null);
  const [duration, setDuration] = useState(0);
  const [micGain, setMicGain] = useState<number>(1.0);
  const [isConvertingWav, setIsConvertingWav] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const animFrameRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      cleanup();
    };
  }, []);

  const cleanup = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close();
    }
  };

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
      analyser.getByteFrequencyData(dataArray);

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#09090b';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const barWidth = (canvas.width / bufferLength) * 2.5;
      let barHeight;
      let x = 0;

      for (let i = 0; i < bufferLength; i++) {
        barHeight = (dataArray[i] / 255) * canvas.height;

        const grad = ctx.createLinearGradient(0, canvas.height - barHeight, 0, canvas.height);
        grad.addColorStop(0, '#f59e0b');
        grad.addColorStop(1, '#ef4444');
        ctx.fillStyle = grad;

        ctx.fillRect(x, canvas.height - barHeight, barWidth - 1, barHeight);
        x += barWidth;
      }
    };
    render();
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const audioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;

      const gainNode = audioCtx.createGain();
      gainNode.gain.setValueAtTime(micGain, audioCtx.currentTime);
      gainNodeRef.current = gainNode;

      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(gainNode);
      gainNode.connect(analyser);

      audioCtxRef.current = audioCtx;
      analyserRef.current = analyser;

      drawVisualizer();

      const chunks: Blob[] = [];
      const mime = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4';
      const recorder = new MediaRecorder(stream, { mimeType: mime });

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = async () => {
        const rawBlob = new Blob(chunks, { type: mime });
        setRecordedUrl(URL.createObjectURL(rawBlob));
        setIsRecording(false);
        setIsPaused(false);
        cleanup();

        // Convert to standard 16-bit PCM WAV
        setIsConvertingWav(true);
        try {
          const buffer = await fileToAudioBuffer(rawBlob);
          const wavBlob = audioBufferToWav(buffer);
          setWavUrl(URL.createObjectURL(wavBlob));
        } catch (err) {
          console.warn('WAV conversion fallback', err);
        } finally {
          setIsConvertingWav(false);
        }

        try {
          confetti({ particleCount: 40, spread: 50, origin: { y: 0.7 } });
        } catch {
          // ignore
        }
      };

      recorder.start(100);
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      setIsPaused(false);
      setDuration(0);

      timerRef.current = setInterval(() => {
        setDuration((d) => d + 1);
      }, 1000);
    } catch (err: unknown) {
      alert(lang === 'es' ? 'No se pudo acceder al micrófono: ' + (err as Error).message : 'Could not access microphone: ' + (err as Error).message);
    }
  };

  const handleGainChange = (newGain: number) => {
    setMicGain(newGain);
    if (gainNodeRef.current && audioCtxRef.current) {
      gainNodeRef.current.gain.setValueAtTime(newGain, audioCtxRef.current.currentTime);
    }
  };

  const pauseResume = () => {
    if (!mediaRecorderRef.current) return;
    if (isPaused) {
      mediaRecorderRef.current.resume();
      setIsPaused(false);
      timerRef.current = setInterval(() => setDuration((d) => d + 1), 1000);
    } else {
      mediaRecorderRef.current.pause();
      setIsPaused(true);
      if (timerRef.current) clearInterval(timerRef.current);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const handleReset = () => {
    cleanup();
    if (recordedUrl) URL.revokeObjectURL(recordedUrl);
    if (wavUrl) URL.revokeObjectURL(wavUrl);
    setRecordedUrl('');
    setWavUrl(null);
    setDuration(0);
    setIsRecording(false);
    setIsPaused(false);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title={lang === 'es' ? 'Grabadora de Voz Online' : 'Online Voice Recorder'}
        description={
          lang === 'es'
            ? 'Graba tu voz o audio de instrumentos con control de ganancia de entrada, visualizador de espectro en tiempo real y descarga en WAV o WebM.'
            : 'Record voice or instruments with microphone gain control, live frequency visualizer, and export to lossless 16-bit WAV or WebM.'
        }
        category="audio"
        categoryName={lang === 'es' ? 'Herramientas de Audio' : 'Audio Tools'}
        currentToolId="audio-voice-recorder"
      />

      <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-zinc-800 shadow-2xl">
        {recordedUrl ? (
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-zinc-800 mb-6">
              <h3 className="font-bold text-white">
                {lang === 'es' ? 'Grabación de voz lista' : 'Voice recording ready'}
              </h3>
              <button
                onClick={handleReset}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white bg-zinc-900 border border-zinc-800 flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {lang === 'es' ? 'Nueva Grabación' : 'New Recording'}
              </button>
            </div>

            <div className="p-8 bg-zinc-950/80 rounded-2xl border border-zinc-850 flex flex-col items-center gap-4 mb-6">
              <div className="w-16 h-16 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold">
                <Mic className="w-8 h-8" />
              </div>
              <p className="text-sm font-mono text-zinc-300">
                {lang === 'es' ? 'Duración:' : 'Duration:'} {formatTime(duration)}
              </p>
              <audio src={wavUrl || recordedUrl} controls className="w-full max-w-md" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {wavUrl && (
                <a
                  href={wavUrl}
                  download={`voz_${Date.now()}.wav`}
                  className="py-3.5 px-6 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-black font-bold text-xs shadow-lg shadow-amber-500/25 flex items-center justify-center gap-2 cursor-pointer touch-manipulation min-h-[48px]"
                >
                  <FileAudio className="w-4 h-4" />
                  {lang === 'es' ? 'Descargar WAV (Estudio 16-bit)' : 'Download WAV (16-bit Lossless)'}
                </a>
              )}

              <a
                href={recordedUrl}
                download={`voz_${Date.now()}.webm`}
                className="py-3.5 px-6 rounded-2xl bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 text-zinc-300 hover:text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer touch-manipulation min-h-[48px]"
              >
                <Download className="w-4 h-4" />
                {lang === 'es' ? 'Descargar WebM (Original)' : 'Download WebM (Original)'}
              </a>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center text-center">
            {/* Visualizer Canvas */}
            <div className="w-full max-w-lg h-36 bg-zinc-950 rounded-2xl border border-zinc-850 overflow-hidden mb-6 flex items-center justify-center">
              {isRecording ? (
                <canvas ref={canvasRef} width={400} height={140} className="w-full h-full block" />
              ) : (
                <div className="text-zinc-600 flex flex-col items-center gap-2">
                  <Mic className="w-8 h-8 opacity-40" />
                  <span className="text-xs">
                    {lang === 'es' ? 'El visualizador se activará al iniciar la grabación' : 'Visualizer will activate once recording starts'}
                  </span>
                </div>
              )}
            </div>

            {/* Timer readout */}
            <div className="font-mono text-3xl font-extrabold text-white mb-6">
              {formatTime(duration)}
            </div>

            {/* Mic Gain Slider */}
            <div className="flex items-center gap-3 p-3 bg-zinc-950/80 rounded-2xl border border-zinc-850 mb-6 max-w-sm w-full">
              <Volume2 className="w-4 h-4 text-amber-400 shrink-0" />
              <div className="flex-1">
                <div className="flex justify-between text-[11px] font-semibold text-zinc-400 mb-1">
                  <span>{lang === 'es' ? 'Ganancia Micrófono' : 'Mic Input Gain'}</span>
                  <span className="font-mono text-amber-400">{micGain.toFixed(1)}x</span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="3.0"
                  step="0.1"
                  value={micGain}
                  onChange={(e) => handleGainChange(Number(e.target.value))}
                  className="w-full accent-amber-500"
                />
              </div>
            </div>

            {/* Recording Controls */}
            {!isRecording ? (
              <button
                onClick={startRecording}
                className="px-8 py-4 rounded-2xl bg-gradient-to-r from-amber-500 to-red-500 hover:from-amber-400 hover:to-red-400 text-white font-bold text-base shadow-xl shadow-amber-500/25 flex items-center gap-3 cursor-pointer transition-transform hover:scale-105 active:scale-95"
              >
                <Mic className="w-5 h-5" />
                {lang === 'es' ? 'Iniciar Grabación de Voz' : 'Start Voice Recording'}
              </button>
            ) : (
              <div className="flex items-center gap-3">
                <button
                  onClick={pauseResume}
                  className="px-5 py-3 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-white font-semibold text-xs border border-zinc-700 flex items-center gap-2 cursor-pointer"
                >
                  {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                  {isPaused ? (lang === 'es' ? 'Reanudar' : 'Resume') : (lang === 'es' ? 'Pausar' : 'Pause')}
                </button>

                <button
                  onClick={stopRecording}
                  className="px-6 py-3 rounded-2xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs shadow-lg shadow-red-600/30 flex items-center gap-2 cursor-pointer"
                >
                  <Square className="w-4 h-4 fill-white" />
                  {lang === 'es' ? 'Finalizar Grabación' : 'Stop Recording'}
                </button>
              </div>
            )}

            <div className="mt-8 flex items-center gap-2 text-xs text-zinc-500">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>
                {lang === 'es'
                  ? 'Privacidad garantizada: Tu voz no se envía a servidores.'
                  : 'Privacy guaranteed: Zero audio leaves your computer.'}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
