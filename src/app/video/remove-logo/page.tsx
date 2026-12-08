'use client';

import React, { useState, useRef } from 'react';
import { EyeOff, Play, Pause, RotateCcw } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { processVideo } from '@/lib/video/video-engine';
import { useI18n } from '@/lib/i18n/context';
import { notifyFailure } from '@/lib/ui/notify';

export default function RemoveLogoPage() {
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string>('');

  // Normalized blur area (0..1)
  const [blurBox, setBlurBox] = useState<{ x: number; y: number; width: number; height: number }>({
    x: 0.75,
    y: 0.05,
    width: 0.2,
    height: 0.12,
  });

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const { lang } = useI18n();

  const videoRef = useRef<HTMLVideoElement>(null);

  const handleVideoSelect = (file: File) => {
    setVideoFile(file);
    setVideoUrl(URL.createObjectURL(file));
  };

  const handleTogglePlay = () => {
    if (!videoRef.current) return;
    if (isPlaying) videoRef.current.pause();
    else videoRef.current.play();
    setIsPlaying(!isPlaying);
  };

  const handleExport = async () => {
    if (!videoFile) return;
    setIsProcessing(true);
    setProgress(5);

    try {
      const blob = await processVideo(videoFile, {
        blurArea: blurBox,
        onProgress: (p) => setProgress(p),
      });
      setResultBlob(blob);
    } catch (err: unknown) {
      notifyFailure('No se pudo quitar el logo.', 'Could not remove the logo.', err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    setVideoFile(null);
    setVideoUrl('');
    setResultBlob(null);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title={lang === 'es' ? 'Quitar Logo de Video' : 'Remove Logo from Video'}
        description={
          lang === 'es'
            ? 'Cubre o difumina logos, marcas de agua y marcas de tiempo directamente en tu navegador.'
            : 'Cover or blur logos, watermarks, and timestamps directly in your browser without quality loss.'
        }
        category="video"
        categoryName={lang === 'es' ? 'Herramientas de Video' : 'Video Tools'}
        currentToolId="video-remove-logo"
      />

      {!videoFile ? (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            acceptedExtensions="video/*,.mp4,.webm,.mov"
            onFileSelected={handleVideoSelect}
            title={lang === 'es' ? 'Arrastra el video para quitar el logo' : 'Drop video to remove logo or watermark'}
            icon="video"
          />
        </div>
      ) : resultBlob ? (
        <ExportPanel
          resultBlob={resultBlob}
          fileName="clean-video.webm"
          fileType="video"
          originalSize={videoFile.size}
          onReset={handleReset}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            <div className="relative rounded-2xl overflow-hidden bg-black aspect-video flex items-center justify-center border border-zinc-800">
              <video
                ref={videoRef}
                src={videoUrl}
                className="w-full h-full object-contain"
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
              />

              {/* Visual blur box overlay */}
              <div
                className="absolute border-2 border-dashed border-amber-400 bg-amber-400/20 backdrop-blur-md flex items-center justify-center pointer-events-none rounded-lg"
                style={{
                  left: `${blurBox.x * 100}%`,
                  top: `${blurBox.y * 100}%`,
                  width: `${blurBox.width * 100}%`,
                  height: `${blurBox.height * 100}%`,
                }}
              >
                <span className="text-[10px] uppercase font-bold text-amber-300 bg-black/60 px-1.5 py-0.5 rounded">
                  Logo Mask
                </span>
              </div>
            </div>

            <div className="flex items-center justify-center gap-4 bg-zinc-900/60 p-4 rounded-xl border border-zinc-800">
              <button
                onClick={handleTogglePlay}
                className="p-3 bg-purple-600 hover:bg-purple-500 text-white rounded-full transition shadow-lg"
              >
                {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
              </button>
            </div>
          </div>

          <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-6 space-y-6">
            <div className="flex items-center gap-2 text-zinc-200 font-semibold text-sm">
              <EyeOff className="w-4 h-4 text-amber-400" />
              <span>Mask Box Controls</span>
            </div>

            <div className="space-y-4">
              <div className="space-y-1">
                <div className="flex justify-between text-xs text-zinc-400">
                  <span>Horizontal Position (X)</span>
                  <span>{Math.round(blurBox.x * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="0.8"
                  step="0.02"
                  value={blurBox.x}
                  onChange={(e) => setBlurBox((prev) => ({ ...prev, x: parseFloat(e.target.value) }))}
                  className="w-full accent-amber-500"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs text-zinc-400">
                  <span>Vertical Position (Y)</span>
                  <span>{Math.round(blurBox.y * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="0.85"
                  step="0.02"
                  value={blurBox.y}
                  onChange={(e) => setBlurBox((prev) => ({ ...prev, y: parseFloat(e.target.value) }))}
                  className="w-full accent-amber-500"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs text-zinc-400">
                  <span>Mask Width</span>
                  <span>{Math.round(blurBox.width * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0.05"
                  max="0.5"
                  step="0.02"
                  value={blurBox.width}
                  onChange={(e) => setBlurBox((prev) => ({ ...prev, width: parseFloat(e.target.value) }))}
                  className="w-full accent-amber-500"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs text-zinc-400">
                  <span>Mask Height</span>
                  <span>{Math.round(blurBox.height * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0.05"
                  max="0.3"
                  step="0.02"
                  value={blurBox.height}
                  onChange={(e) => setBlurBox((prev) => ({ ...prev, height: parseFloat(e.target.value) }))}
                  className="w-full accent-amber-500"
                />
              </div>
            </div>

            <button
              onClick={handleExport}
              disabled={isProcessing}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-medium rounded-xl shadow-lg transition"
            >
              Export Video Without Logo
            </button>
          </div>
        </div>
      )}

      <ProcessingOverlay
        isProcessing={isProcessing}
        progress={progress}
        statusText={lang === 'es' ? 'Difuminando logo y renderizando...' : 'Blurring logo and rendering video...'}
      />
    </div>
  );
}
