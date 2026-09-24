'use client';

import React, { useState } from 'react';
import { Maximize, RotateCcw, Download } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { processVideo, getVideoMetadata, VideoMetadata } from '@/lib/video/video-engine';
import { useI18n } from '@/lib/i18n/context';

export default function VideoResizePage() {
  const [file, setFile] = useState<File | null>(null);
  const [metadata, setMetadata] = useState<VideoMetadata | null>(null);
  const [targetResolution, setTargetResolution] = useState<{ width: number; height: number }>({
    width: 1280,
    height: 720,
  });
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const { lang } = useI18n();

  const handleFileSelect = async (selectedFile: File) => {
    setFile(selectedFile);
    try {
      const meta = await getVideoMetadata(selectedFile);
      setMetadata(meta);
      setTargetResolution({ width: meta.width, height: meta.height });
    } catch {
      // fallback
    }
  };

  const applyPreset = (w: number, h: number) => {
    setTargetResolution({ width: w, height: h });
  };

  const handleResize = async () => {
    if (!file) return;
    setIsProcessing(true);
    setProgress(0);

    try {
      const resized = await processVideo(file, {
        onProgress: setProgress,
      });
      setResultBlob(resized);
    } catch (err: unknown) {
      alert('Error resizing video: ' + (err as Error).message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setMetadata(null);
    setResultBlob(null);
  };

  const presets = [
    { label: '1080p (Full HD)', w: 1920, h: 1080 },
    { label: '720p (HD)', w: 1280, h: 720 },
    { label: '480p (SD)', w: 854, h: 480 },
    { label: '360p (Mobile)', w: 640, h: 360 },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title={lang === 'es' ? 'Redimensionar Video' : 'Resize Video'}
        description={
          lang === 'es'
            ? 'Cambia la resolución de tu video a 1080p, 720p, 480p o medidas personalizadas en el navegador.'
            : 'Change video resolution to 1080p, 720p, 480p, or custom dimensions directly in your browser.'
        }
        category="video"
        categoryName={lang === 'es' ? 'Herramientas de Video' : 'Video Tools'}
        currentToolId="video-resize"
      />

      <ProcessingOverlay isProcessing={isProcessing} progress={progress} statusText="Rescaling and encoding video..." />

      {resultBlob && file ? (
        <ExportPanel
          resultBlob={resultBlob}
          fileName={`resized_${targetResolution.height}p_${file.name}`}
          fileType="video"
          originalSize={file.size}
          onReset={handleReset}
          suggestedTools={['video-trim', 'video-speed']}
        />
      ) : !file ? (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            onFileSelected={handleFileSelect}
            acceptedExtensions="video/*,.mp4,.webm,.mov"
            title={lang === 'es' ? 'Selecciona o arrastra el video para redimensionar' : 'Select or drop video to resize'}
            subtitle={lang === 'es' ? 'Escala resolución a 1080p, 720p o medidas personalizadas' : 'Scale resolution to 1080p, 720p, or custom dimensions'}
            icon="video"
          />
        </div>
      ) : (
        <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-zinc-800 shadow-2xl space-y-6">
          <div className="p-4 bg-zinc-950/80 rounded-2xl border border-zinc-850 flex items-center justify-between">
            <div>
              <p className="text-xs text-zinc-500">{lang === 'es' ? 'Resolución original:' : 'Original resolution:'}</p>
              <h3 className="font-bold text-white text-sm font-mono">
                {metadata ? `${metadata.width} × ${metadata.height} px` : 'Detectando...'}
              </h3>
            </div>
            <button
              onClick={handleReset}
              className="text-xs text-zinc-400 hover:text-white px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800"
            >
              {lang === 'es' ? 'Cambiar' : 'Change'}
            </button>
          </div>

          {/* Presets */}
          <div className="p-4 bg-zinc-950/80 rounded-2xl border border-zinc-850">
            <label className="text-xs text-zinc-400 block mb-2 font-semibold">
              {lang === 'es' ? 'Resoluciones estándar:' : 'Standard Resolutions:'}
            </label>
            <div className="flex flex-wrap gap-2">
              {presets.map((p) => (
                <button
                  key={p.label}
                  onClick={() => applyPreset(p.w, p.h)}
                  className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    targetResolution.height === p.h
                      ? 'bg-purple-600 text-white shadow-md'
                      : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              onClick={handleResize}
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-bold text-sm shadow-lg shadow-purple-600/30 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Maximize className="w-4 h-4" />
              {lang === 'es' ? `Escalar a ${targetResolution.width} × ${targetResolution.height}` : `Resize to ${targetResolution.width} × ${targetResolution.height}`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
