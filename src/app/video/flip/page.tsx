'use client';

import React, { useState } from 'react';
import { FlipHorizontal, FlipVertical, RotateCcw } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { processVideo } from '@/lib/video/video-engine';
import { useI18n } from '@/lib/i18n/context';

export default function VideoFlipPage() {
  const [file, setFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string>('');
  const [flipH, setFlipH] = useState<boolean>(true);
  const [flipV, setFlipV] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const { lang } = useI18n();

  const handleFileSelect = (selectedFile: File) => {
    setFile(selectedFile);
    setVideoUrl(URL.createObjectURL(selectedFile));
  };

  const handleProcess = async () => {
    if (!file) return;
    setIsProcessing(true);
    setProgress(0);

    try {
      const processed = await processVideo(file, {
        flipHorizontal: flipH,
        flipVertical: flipV,
        onProgress: setProgress,
      });
      setResultBlob(processed);
    } catch (err: unknown) {
      alert('Error flipping video: ' + (err as Error).message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setVideoUrl('');
    setResultBlob(null);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title={lang === 'es' ? 'Voltear Video (Efecto Espejo)' : 'Flip Video (Mirror Effect)'}
        description={
          lang === 'es'
            ? 'Invierte horizontal o verticalmente cualquier video con un clic.'
            : 'Mirror video horizontally or invert vertically with one click in your browser.'
        }
        category="video"
        categoryName={lang === 'es' ? 'Herramientas de Video' : 'Video Tools'}
        currentToolId="video-flip"
      />

      <ProcessingOverlay isProcessing={isProcessing} progress={progress} statusText="Rendering flipped video frames..." />

      {resultBlob && file ? (
        <ExportPanel
          resultBlob={resultBlob}
          fileName={`flipped_${file.name}`}
          fileType="video"
          originalSize={file.size}
          onReset={handleReset}
          suggestedTools={['video-trim', 'video-crop']}
        />
      ) : !file ? (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            onFileSelected={handleFileSelect}
            acceptedExtensions="video/*,.mp4,.webm,.mov"
            title={lang === 'es' ? 'Selecciona o arrastra el video para voltear' : 'Select or drop video to flip'}
            subtitle={lang === 'es' ? 'Efecto espejo horizontal o vertical' : 'Mirror horizontal or vertical orientation'}
            icon="video"
          />
        </div>
      ) : (
        <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-zinc-800 shadow-2xl space-y-6">
          {/* Flip Mode Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => setFlipH((h) => !h)}
              className={`px-5 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 cursor-pointer transition-all ${
                flipH
                  ? 'bg-purple-600 text-white shadow-md border-purple-500'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
              }`}
            >
              <FlipHorizontal className="w-4 h-4" />
              {lang === 'es' ? 'Espejo Horizontal' : 'Horizontal Flip (Mirror)'}
            </button>
            <button
              onClick={() => setFlipV((v) => !v)}
              className={`px-5 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 cursor-pointer transition-all ${
                flipV
                  ? 'bg-purple-600 text-white shadow-md border-purple-500'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
              }`}
            >
              <FlipVertical className="w-4 h-4" />
              {lang === 'es' ? 'Espejo Vertical' : 'Vertical Flip (Invert)'}
            </button>
          </div>

          {/* Video Preview */}
          <div className="rounded-2xl overflow-hidden bg-black max-h-[440px] flex items-center justify-center">
            <video
              src={videoUrl}
              controls
              style={{
                transform: `scale(${flipH ? -1 : 1}, ${flipV ? -1 : 1})`,
                transition: 'transform 0.2s ease-out',
              }}
              className="max-h-[440px] w-auto mx-auto rounded-xl block"
            />
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
            <button
              onClick={handleReset}
              className="w-full sm:w-auto px-5 py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-800 text-sm font-medium transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              onClick={handleProcess}
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-bold text-sm shadow-lg shadow-purple-600/30 flex items-center justify-center gap-2 cursor-pointer"
            >
              <FlipHorizontal className="w-4 h-4" />
              {lang === 'es' ? 'Guardar Video Volteado' : 'Save Flipped Video'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
