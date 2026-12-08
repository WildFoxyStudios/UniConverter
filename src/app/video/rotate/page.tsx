'use client';

import React, { useState, useRef } from 'react';
import { RotateCw, RotateCcw, FlipHorizontal, FlipVertical, Play, Pause, RefreshCw } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { processVideo } from '@/lib/video/video-engine';
import { notifyFailure } from '@/lib/ui/notify';

export default function VideoRotatePage() {
  const [file, setFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string>('');
  const [rotation, setRotation] = useState<number>(0); // 0, 90, 180, 270
  const [flipH, setFlipH] = useState<boolean>(false);
  const [flipV, setFlipV] = useState<boolean>(false);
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
    setRotation(0);
    setFlipH(false);
    setFlipV(false);
  };

  const handleRotateCW = () => setRotation((r) => (r + 90) % 360);
  const handleRotateCCW = () => setRotation((r) => (r - 90 + 360) % 360);

  const handleProcess = async () => {
    if (!file) return;
    setIsProcessing(true);
    setProgress(0);
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const rotated = await processVideo(file, {
        rotation,
        flipHorizontal: flipH,
        flipVertical: flipV,
        onProgress: setProgress,
        signal: controller.signal,
      });
      setResultBlob(rotated);
    } catch (err: unknown) {
      if ((err as Error).message !== 'Operación cancelada') {
        notifyFailure('No se pudo rotar el video.', 'Could not rotate the video.', err);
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
    setRotation(0);
    setFlipH(false);
    setFlipV(false);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title="Rotar y Voltear Video"
        description="Gira videos en 90°, 180° o 270° o aplica efecto espejo horizontal/vertical fácilmente."
        category="video"
        categoryName="Herramientas de Video"
        currentToolId="video-rotate"
      />

      <ProcessingOverlay
        isProcessing={isProcessing}
        progress={progress}
        statusText="Aplicando rotación y codificando video..."
        onCancel={() => {
          abortControllerRef.current?.abort();
          setIsProcessing(false);
        }}
      />

      {resultBlob && file ? (
        <ExportPanel
          resultBlob={resultBlob}
          fileName={`rotado_${file.name}`}
          fileType="video"
          originalSize={file.size}
          onReset={handleReset}
          suggestedTools={['video-trim', 'video-crop', 'video-speed']}
        />
      ) : !file ? (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            onFileSelected={handleFileSelect}
            acceptedExtensions="video/*,.mp4,.webm,.mov"
            title={{ es: 'Selecciona o arrastra el video para rotar', en: 'Choose or drop a video to rotate' }}
            subtitle={{ es: 'Gira videos grabados en orientación incorrecta', en: 'Fix videos recorded in the wrong orientation' }}
            icon="video"
          />
        </div>
      ) : (
        <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-zinc-800 shadow-2xl">
          {/* Controls Bar */}
          <div className="flex flex-wrap items-center justify-center gap-3 mb-6 p-2 bg-zinc-950/80 rounded-2xl border border-zinc-850">
            <button
              onClick={handleRotateCCW}
              className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-800 text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors"
            >
              <RotateCcw className="w-4 h-4 text-purple-400" />
              -90° (Antihorario)
            </button>
            <button
              onClick={handleRotateCW}
              className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-800 text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors"
            >
              <RotateCw className="w-4 h-4 text-purple-400" />
              +90° (Horario)
            </button>
            <div className="h-6 w-px bg-zinc-800 mx-1 hidden sm:block" />
            <button
              onClick={() => setFlipH((h) => !h)}
              className={`px-4 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors ${
                flipH
                  ? 'bg-purple-600/20 border-purple-500 text-purple-300'
                  : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-800 text-zinc-400 hover:text-white'
              }`}
            >
              <FlipHorizontal className="w-4 h-4" />
              Espejo Horizontal
            </button>
            <button
              onClick={() => setFlipV((v) => !v)}
              className={`px-4 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors ${
                flipV
                  ? 'bg-purple-600/20 border-purple-500 text-purple-300'
                  : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-800 text-zinc-400 hover:text-white'
              }`}
            >
              <FlipVertical className="w-4 h-4" />
              Espejo Vertical
            </button>
          </div>

          {/* Interactive Transform Preview */}
          <div className="rounded-2xl overflow-hidden bg-black min-h-[380px] max-h-[460px] flex items-center justify-center relative mb-6">
            <video
              ref={videoRef}
              src={videoUrl}
              loop
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              style={{
                transform: `rotate(${rotation}deg) scale(${flipH ? -1 : 1}, ${flipV ? -1 : 1})`,
                transition: 'transform 0.25s ease-out',
                maxHeight: rotation % 180 !== 0 ? '300px' : '440px',
              }}
              className="w-auto mx-auto rounded-xl block shadow-2xl"
            />

            {/* Play/Pause Toggle button */}
            <button
              onClick={togglePlay}
              className="absolute bottom-4 left-4 p-3 rounded-xl bg-black/60 hover:bg-black/80 backdrop-blur-md border border-white/20 text-white flex items-center justify-center cursor-pointer z-20"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>

            {/* State badge */}
            <div className="absolute top-4 right-4 px-3 py-1 rounded-xl bg-black/60 backdrop-blur-md border border-white/10 text-xs font-mono text-zinc-300">
              Rotación: {rotation}° {flipH ? '• H-Flip' : ''} {flipV ? '• V-Flip' : ''}
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <button
              onClick={handleReset}
              className="w-full sm:w-auto px-5 py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-800 text-sm font-medium transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Cambiar Video
            </button>

            <button
              onClick={handleProcess}
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCw className="w-4 h-4" />
              Guardar Video Rotado
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
