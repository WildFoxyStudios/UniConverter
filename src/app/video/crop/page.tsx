'use client';

import React, { useState, useRef } from 'react';
import { Crop, RotateCcw, Play, Pause } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { CropOverlay, CropRect } from '@/components/shared/CropOverlay';
import { processVideo, getVideoMetadata, VideoMetadata } from '@/lib/video/video-engine';
import { notifyFailure } from '@/lib/ui/notify';

export default function VideoCropPage() {
  const [file, setFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string>('');
  const [metadata, setMetadata] = useState<VideoMetadata | null>(null);
  const [crop, setCrop] = useState<CropRect>({ x: 0.1, y: 0.1, width: 0.8, height: 0.8 });
  const [aspectRatio, setAspectRatio] = useState<'free' | '16:9' | '9:16' | '1:1' | '4:5'>('free');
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
    } catch {
      // fallback
    }
  };

  const applyPreset = (preset: 'free' | '16:9' | '9:16' | '1:1' | '4:5') => {
    setAspectRatio(preset);
    if (!metadata) return;

    if (preset === '1:1') {
      setCrop({ x: 0.2, y: 0.1, width: 0.6, height: 0.6 });
    } else if (preset === '16:9') {
      setCrop({ x: 0.05, y: 0.15, width: 0.9, height: 0.9 * (9 / 16) });
    } else if (preset === '9:16') {
      setCrop({ x: 0.3, y: 0.05, width: 0.4, height: 0.4 * (16 / 9) });
    } else if (preset === '4:5') {
      setCrop({ x: 0.25, y: 0.1, width: 0.5, height: 0.5 * (5 / 4) });
    } else {
      setCrop({ x: 0.1, y: 0.1, width: 0.8, height: 0.8 });
    }
  };

  const handleProcessCrop = async () => {
    if (!file) return;
    setIsProcessing(true);
    setProgress(0);
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const cropped = await processVideo(file, {
        cropBox: crop,
        onProgress: setProgress,
        signal: controller.signal,
      });
      setResultBlob(cropped);
    } catch (err: unknown) {
      if ((err as Error).message !== 'Operación cancelada') {
        notifyFailure('No se pudo recortar el video.', 'Could not crop the video.', err);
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
    setMetadata(null);
    setResultBlob(null);
    setProgress(0);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title="Recortar Marco de Video (Crop)"
        description="Ajusta el área de visualización o convierte a formato vertical para TikTok, cuadrado para Instagram o panorámico."
        category="video"
        categoryName="Herramientas de Video"
        currentToolId="video-crop"
      />

      <ProcessingOverlay
        isProcessing={isProcessing}
        progress={progress}
        statusText="Recortando y recomponiendo resolución..."
        onCancel={() => {
          abortControllerRef.current?.abort();
          setIsProcessing(false);
        }}
      />

      {resultBlob && file ? (
        <ExportPanel
          resultBlob={resultBlob}
          fileName={`recorte_${file.name}`}
          fileType="video"
          originalSize={file.size}
          onReset={handleReset}
          suggestedTools={['video-trim', 'video-speed', 'video-rotate']}
        />
      ) : !file ? (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            onFileSelected={handleFileSelect}
            acceptedExtensions="video/*,.mp4,.webm,.mov"
            title={{ es: 'Selecciona o arrastra el video para recortar el marco', en: 'Choose or drop a video to crop' }}
            subtitle={{ es: 'Recorta cualquier resolución y ajusta la relación de aspecto', en: 'Crop any resolution and set the aspect ratio' }}
            icon="video"
          />
        </div>
      ) : (
        <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-zinc-800 shadow-2xl">
          {/* Preset Buttons */}
          <div className="flex flex-wrap items-center gap-2 mb-6 p-1.5 bg-zinc-950/80 rounded-2xl border border-zinc-850">
            <span className="text-xs font-semibold text-zinc-400 px-3">Proporción:</span>
            {[
              { id: 'free', label: 'Libre' },
              { id: '16:9', label: '16:9 (YouTube)' },
              { id: '9:16', label: '9:16 (TikTok/Reels)' },
              { id: '1:1', label: '1:1 (Cuadrado)' },
              { id: '4:5', label: '4:5 (Post)' },
            ].map((p) => (
              <button
                key={p.id}
                onClick={() => applyPreset(p.id as any)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  aspectRatio === p.id
                    ? 'bg-purple-600 text-white shadow-md'
                    : 'text-zinc-400 hover:text-white bg-zinc-900/60'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Interactive Crop Stage */}
          <div className="rounded-2xl overflow-hidden bg-black max-h-[460px] flex items-center justify-center relative mb-6">
            <video
              ref={videoRef}
              src={videoUrl}
              loop
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              className="max-h-[460px] w-auto mx-auto rounded-xl block"
            />

            {/* Crop Overlay */}
            <CropOverlay
              crop={crop}
              onChange={setCrop}
              aspectRatioPreset={aspectRatio}
            />

            {/* Play/Pause Toggle button */}
            <button
              onClick={togglePlay}
              className="absolute bottom-4 left-4 p-3 rounded-xl bg-black/60 hover:bg-black/80 backdrop-blur-md border border-white/20 text-white flex items-center justify-center cursor-pointer z-20"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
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
              onClick={handleProcessCrop}
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Crop className="w-4 h-4" />
              Recortar y Guardar Video
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
