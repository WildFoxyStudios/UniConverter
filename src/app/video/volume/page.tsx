'use client';

import React, { useState, useRef } from 'react';
import { Volume2, VolumeX, Play, Pause, RotateCcw } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { processVideo } from '@/lib/video/video-engine';
import { notifyFailure } from '@/lib/ui/notify';

export default function VideoVolumePage() {
  const [file, setFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string>('');
  const [volume, setVolume] = useState<number>(1.5); // 0 to 3.0
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  // Processing state
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);

  const handleFileSelect = (selectedFile: File) => {
    setFile(selectedFile);
    setVideoUrl(URL.createObjectURL(selectedFile));
    setVolume(1.5);
  };

  const handleProcess = async () => {
    if (!file) return;
    setIsProcessing(true);
    setProgress(0);
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const processed = await processVideo(file, {
        volume,
        onProgress: setProgress,
        signal: controller.signal,
      });
      setResultBlob(processed);
    } catch (err: unknown) {
      if ((err as Error).message !== 'Operación cancelada') {
        notifyFailure('No se pudo ajustar el volumen.', 'Could not change the volume.', err);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
    } else {
      videoRef.current.play();
      setIsPlaying(true);
    }
  };

  const handleReset = () => {
    setFile(null);
    setVideoUrl('');
    setResultBlob(null);
    setProgress(0);
  };

  const presets = [
    { label: 'Silenciar (0%)', val: 0 },
    { label: '50%', val: 0.5 },
    { label: '100% (Original)', val: 1.0 },
    { label: '150%', val: 1.5 },
    { label: '200%', val: 2.0 },
    { label: '300% (Máx)', val: 3.0 },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title="Cambiar Volumen de Video"
        description="Aumenta el volumen hasta 300% o silencia completamente el audio de cualquier video."
        category="video"
        categoryName="Herramientas de Video"
        currentToolId="video-volume"
      />

      <ProcessingOverlay
        isProcessing={isProcessing}
        progress={progress}
        statusText="Ajustando ganancia de audio del video..."
        onCancel={() => {
          abortControllerRef.current?.abort();
          setIsProcessing(false);
        }}
      />

      {resultBlob && file ? (
        <ExportPanel
          resultBlob={resultBlob}
          fileName={`volumen_${Math.round(volume * 100)}%_${file.name}`}
          fileType="video"
          originalSize={file.size}
          onReset={handleReset}
          suggestedTools={['video-trim', 'video-crop', 'audio-converter']}
        />
      ) : !file ? (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            onFileSelected={handleFileSelect}
            acceptedExtensions="video/*,.mp4,.webm,.mov"
            title={{ es: 'Selecciona o arrastra el video para modificar su volumen', en: 'Choose or drop a video to change its volume' }}
            subtitle={{ es: 'Amplifica audios bajos o silencia clips de video', en: 'Boost quiet audio or mute video clips' }}
            icon="video"
          />
        </div>
      ) : (
        <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-zinc-800 shadow-2xl">
          {/* Preset Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-2 mb-6 p-2 bg-zinc-950/80 rounded-2xl border border-zinc-850">
            {presets.map((p) => (
              <button
                key={p.val}
                onClick={() => setVolume(p.val)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  volume === p.val
                    ? 'bg-purple-600 text-white shadow-md'
                    : 'text-zinc-400 hover:text-white bg-zinc-900/60'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Video Preview */}
          <div className="rounded-2xl overflow-hidden bg-black max-h-[440px] flex items-center justify-center relative mb-6">
            <video
              ref={videoRef}
              src={videoUrl}
              loop
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              className="max-h-[440px] w-auto mx-auto rounded-xl block"
            />

            <button
              onClick={togglePlay}
              className="absolute inset-0 m-auto w-16 h-16 rounded-full bg-black/50 hover:bg-black/70 backdrop-blur-sm border border-white/20 text-white flex items-center justify-center transition-all cursor-pointer"
            >
              {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 ml-1" />}
            </button>

            <div className="absolute top-4 right-4 px-3 py-1 rounded-xl bg-black/60 backdrop-blur-md border border-white/10 text-xs font-mono text-purple-300 flex items-center gap-1.5">
              {volume === 0 ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4" />}
              {Math.round(volume * 100)}%
            </div>
          </div>

          {/* Volume Slider */}
          <div className="bg-zinc-950/80 rounded-2xl p-4 border border-zinc-850 mb-6">
            <div className="flex justify-between items-center text-xs mb-2">
              <span className="text-zinc-400">Nivel de volumen:</span>
              <span className="font-mono text-purple-400 font-bold">{Math.round(volume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={3}
              step={0.05}
              value={volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              className="w-full h-2 bg-zinc-800 rounded-lg cursor-pointer accent-purple-500"
            />
          </div>

          {/* Action buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <button
              onClick={handleReset}
              className="w-full sm:w-auto px-5 py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-800 text-sm font-medium transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Cambiar Video
            </button>

            <button
              onClick={handleProcess}
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Volume2 className="w-4 h-4" />
              Aplicar {Math.round(volume * 100)}% de Volumen
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
