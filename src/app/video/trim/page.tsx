'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, Scissors, RotateCcw, Sparkles } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { processVideo, getVideoMetadata, VideoMetadata } from '@/lib/video/video-engine';
import { formatTime } from '@/lib/audio/audio-engine';
import { notifyFailure } from '@/lib/ui/notify';

export default function VideoTrimPage() {
  const [file, setFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string>('');
  const [metadata, setMetadata] = useState<VideoMetadata | null>(null);
  const [startTime, setStartTime] = useState<number>(0);
  const [endTime, setEndTime] = useState<number>(10);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  // Processing state
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);

  const handleFileSelect = async (selectedFile: File) => {
    setFile(selectedFile);
    const url = URL.createObjectURL(selectedFile);
    setVideoUrl(url);

    try {
      const meta = await getVideoMetadata(selectedFile);
      setMetadata(meta);
      setStartTime(0);
      setEndTime(meta.duration);
      setCurrentTime(0);
    } catch {
      // fallback
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
      if (videoRef.current.currentTime >= endTime) {
        videoRef.current.pause();
        setIsPlaying(false);
      }
    }
  };

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
    } else {
      if (videoRef.current.currentTime >= endTime || videoRef.current.currentTime < startTime) {
        videoRef.current.currentTime = startTime;
      }
      videoRef.current.play();
      setIsPlaying(true);
    }
  };

  const handleSeek = (time: number) => {
    if (videoRef.current) {
      videoRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  // Pro Keyboard Shortcuts Listener
  useEffect(() => {
    if (!videoUrl) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.key.toLowerCase() === 'i' && videoRef.current) {
        e.preventDefault();
        const t = videoRef.current.currentTime;
        if (t < endTime) setStartTime(t);
      } else if (e.key.toLowerCase() === 'o' && videoRef.current) {
        e.preventDefault();
        const t = videoRef.current.currentTime;
        if (t > startTime) setEndTime(t);
      } else if (e.key === 'ArrowLeft' && videoRef.current) {
        e.preventDefault();
        handleSeek(Math.max(0, videoRef.current.currentTime - 0.1));
      } else if (e.key === 'ArrowRight' && videoRef.current) {
        e.preventDefault();
        handleSeek(Math.min(metadata?.duration || 0, videoRef.current.currentTime + 0.1));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [videoUrl, startTime, endTime, metadata?.duration, isPlaying]);

  const handleTrim = async () => {
    if (!file) return;
    setIsProcessing(true);
    setProgress(0);
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const trimmed = await processVideo(file, {
        startSec: startTime,
        endSec: endTime,
        onProgress: setProgress,
        signal: controller.signal,
      });
      setResultBlob(trimmed);
    } catch (err: unknown) {
      if ((err as Error).message !== 'Operación cancelada') {
        notifyFailure('No se pudo procesar el video.', 'Could not process the video.', err);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCancel = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setIsProcessing(false);
  };

  const handleReset = () => {
    setFile(null);
    setVideoUrl('');
    setMetadata(null);
    setResultBlob(null);
    setProgress(0);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title="Cortar Video"
        description="Recorta videos MP4, WebM o MOV con precisión de milisegundos y previsualización inmediata."
        category="video"
        categoryName="Herramientas de Video"
        currentToolId="video-trim"
      />

      <ProcessingOverlay
        isProcessing={isProcessing}
        progress={progress}
        statusText="Recortando y renderizando cuadros en tu navegador..."
        onCancel={handleCancel}
      />

      {resultBlob && file ? (
        <ExportPanel
          resultBlob={resultBlob}
          fileName={`recortado_${file.name}`}
          fileType="video"
          originalSize={file.size}
          onReset={handleReset}
          suggestedTools={['video-crop', 'video-speed', 'video-volume', 'audio-converter']}
        />
      ) : !file ? (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            onFileSelected={handleFileSelect}
            acceptedExtensions="video/*,.mp4,.webm,.mov,.mkv"
            title={{ es: 'Selecciona o arrastra el video para recortar', en: 'Choose or drop a video to trim' }}
            subtitle={{ es: 'Compatible con MP4, WebM, MOV, MKV sin límite de tamaño', en: 'MP4, WebM, MOV and MKV, no size limit' }}
            icon="video"
          />
        </div>
      ) : (
        <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-zinc-800 shadow-2xl">
          {/* Video Preview */}
          <div className="rounded-2xl overflow-hidden bg-black max-h-[460px] flex items-center justify-center relative mb-6">
            <video
              ref={videoRef}
              src={videoUrl}
              onTimeUpdate={handleTimeUpdate}
              onEnded={() => setIsPlaying(false)}
              className="max-h-[460px] w-auto mx-auto rounded-xl"
            />

            {/* Play/Pause center overlay button */}
            <button
              onClick={togglePlay}
              className="absolute inset-0 m-auto w-16 h-16 rounded-full bg-black/50 hover:bg-black/70 backdrop-blur-sm border border-white/20 text-white flex items-center justify-center transition-all cursor-pointer"
            >
              {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 ml-1" />}
            </button>
          </div>

          {/* Time Scrubber / Timeline Slider */}
          <div className="bg-zinc-950/80 rounded-2xl p-5 border border-zinc-850 mb-6">
            <div className="flex items-center justify-between text-xs text-zinc-400 font-mono mb-2">
              <span>{formatTime(currentTime)}</span>
              <div className="hidden sm:flex items-center gap-2 text-[10px] text-zinc-400">
                <span className="flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-700 font-mono text-purple-300">Space</kbd> Play
                </span>
                <span className="flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-700 font-mono text-purple-300">I</kbd> Inicio
                </span>
                <span className="flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-700 font-mono text-purple-300">O</kbd> Fin
                </span>
                <span className="flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-700 font-mono text-purple-300">←/→</kbd> ±0.1s
                </span>
              </div>
              <span>{formatTime(metadata?.duration || 0)}</span>
            </div>

            {/* Scrubber input */}
            <input
              type="range"
              min={0}
              max={metadata?.duration || 100}
              step={0.05}
              value={currentTime}
              onChange={(e) => handleSeek(parseFloat(e.target.value))}
              className="w-full h-2 bg-zinc-800 rounded-lg cursor-pointer mb-6"
            />

            {/* Dual Handles: Start & End times */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3 rounded-xl bg-zinc-900 border border-zinc-800">
                <div className="flex justify-between items-center text-xs mb-1">
                  <span className="text-purple-400 font-semibold">Punto de Inicio</span>
                  <span className="font-mono text-zinc-300">{formatTime(startTime)}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={Math.max(0, endTime - 0.5)}
                  step={0.1}
                  value={startTime}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    setStartTime(val);
                    handleSeek(val);
                  }}
                  className="w-full h-1.5 bg-zinc-800 rounded-lg cursor-pointer accent-purple-500"
                />
              </div>

              <div className="p-3 rounded-xl bg-zinc-900 border border-zinc-800">
                <div className="flex justify-between items-center text-xs mb-1">
                  <span className="text-pink-400 font-semibold">Punto Final</span>
                  <span className="font-mono text-zinc-300">{formatTime(endTime)}</span>
                </div>
                <input
                  type="range"
                  min={startTime + 0.5}
                  max={metadata?.duration || 10}
                  step={0.1}
                  value={endTime}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    setEndTime(val);
                    handleSeek(val);
                  }}
                  className="w-full h-1.5 bg-zinc-800 rounded-lg cursor-pointer accent-pink-500"
                />
              </div>
            </div>

            {/* Clip length badge */}
            <div className="mt-4 pt-3 border-t border-zinc-850 flex items-center justify-between text-xs">
              <span className="text-zinc-400">Duración del fragmento seleccionado:</span>
              <span className="font-mono font-bold text-emerald-400">
                {formatTime(Math.max(0, endTime - startTime))}
              </span>
            </div>
          </div>

          {/* Action Footer */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <button
              onClick={handleReset}
              className="w-full sm:w-auto px-5 py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-800 text-sm font-medium transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Cambiar Video
            </button>

            <button
              onClick={handleTrim}
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Scissors className="w-4 h-4" />
              Cortar y Descargar Video
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
