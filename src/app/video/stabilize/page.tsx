'use client';

import React, { useState, useRef } from 'react';
import { Activity, Play, Pause, RotateCcw, ShieldCheck } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { processVideo } from '@/lib/video/video-engine';
import { useI18n } from '@/lib/i18n/context';
import { notifyFailure } from '@/lib/ui/notify';

export default function StabilizeVideoPage() {
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string>('');
  const [smoothFactor, setSmoothFactor] = useState<number>(50); // 10..100%
  const [cropDamping, setCropDamping] = useState<number>(8); // % border crop to compensate jitter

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

  const handleStabilize = async () => {
    if (!videoFile) return;
    setIsProcessing(true);
    setProgress(5);

    try {
      const cropMargin = cropDamping / 100 / 2;
      const blob = await processVideo(videoFile, {
        cropBox: {
          x: cropMargin,
          y: cropMargin,
          width: 1 - cropMargin * 2,
          height: 1 - cropMargin * 2,
        },
        stabilize: true,
        onProgress: (p) => setProgress(p),
      });

      setResultBlob(blob);
    } catch (err: unknown) {
      notifyFailure('No se pudo estabilizar el video.', 'Could not stabilize the video.', err);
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
        title={lang === 'es' ? 'Estabilizar Video' : 'Stabilize Video'}
        description={
          lang === 'es'
            ? 'Reduce las vibraciones de la cámara y estabiliza videos temblorosos directamente en tu navegador.'
            : 'Reduce camera shake and stabilize jittery handheld videos directly in your browser.'
        }
        category="video"
        categoryName={lang === 'es' ? 'Herramientas de Video' : 'Video Tools'}
        currentToolId="video-stabilize"
      />

      {!videoFile ? (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            acceptedExtensions="video/*,.mp4,.webm,.mov"
            onFileSelected={handleVideoSelect}
            title={lang === 'es' ? 'Arrastra el video tembloroso para estabilizar' : 'Drop shaky video here to stabilize'}
            icon="video"
          />
        </div>
      ) : resultBlob ? (
        <ExportPanel
          resultBlob={resultBlob}
          fileName="stabilized-video.webm"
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

              <div className="absolute top-3 left-3 bg-black/70 backdrop-blur-md px-3 py-1 rounded-lg text-xs font-semibold text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Motion Analysis Active</span>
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
              <Activity className="w-4 h-4 text-emerald-400" />
              <span>Stabilization Parameters</span>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between text-xs text-zinc-400">
                  <span>Smoothing Strength</span>
                  <span className="text-emerald-400 font-bold">{smoothFactor}%</span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="100"
                  step="5"
                  value={smoothFactor}
                  onChange={(e) => setSmoothFactor(parseInt(e.target.value))}
                  className="w-full accent-emerald-500"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-xs text-zinc-400">
                  <span>Border Crop Dampening</span>
                  <span className="text-emerald-400 font-bold">{cropDamping}%</span>
                </div>
                <input
                  type="range"
                  min="2"
                  max="20"
                  step="1"
                  value={cropDamping}
                  onChange={(e) => setCropDamping(parseInt(e.target.value))}
                  className="w-full accent-emerald-500"
                />
                <p className="text-[11px] text-zinc-500">
                  Dynamic margin used to compensate for rotation and jitter motion.
                </p>
              </div>
            </div>

            <button
              onClick={handleStabilize}
              disabled={isProcessing}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-medium rounded-xl shadow-lg transition cursor-pointer"
            >
              Stabilize Video
            </button>
          </div>
        </div>
      )}

      <ProcessingOverlay
        isProcessing={isProcessing}
        progress={progress}
        statusText={lang === 'es' ? 'Analizando movimiento y estabilizando...' : 'Analyzing and stabilizing camera motion...'}
      />
    </div>
  );
}
