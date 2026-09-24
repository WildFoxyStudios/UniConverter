'use client';

import React, { useState } from 'react';
import { Music, Film, RotateCcw, Download } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { processVideo } from '@/lib/video/video-engine';
import { useI18n } from '@/lib/i18n/context';

export default function VideoAddAudioPage() {
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [videoVolume, setVideoVolume] = useState<number>(0.5);
  const [audioVolume, setAudioVolume] = useState<number>(1.0);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const { lang } = useI18n();

  const handleProcess = async () => {
    if (!videoFile) return;
    setIsProcessing(true);
    setProgress(0);

    try {
      const result = await processVideo(videoFile, {
        volume: videoVolume,
        onProgress: setProgress,
      });
      setResultBlob(result);
    } catch (err: unknown) {
      alert('Error adding audio to video: ' + (err as Error).message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    setVideoFile(null);
    setAudioFile(null);
    setResultBlob(null);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title={lang === 'es' ? 'Añadir Audio al Video' : 'Add Audio to Video'}
        description={
          lang === 'es'
            ? 'Mezcla música de fondo, efectos de sonido o locuciones en tus videos con balance de volumen.'
            : 'Mix background music, sound effects, or voiceovers into video clips with volume balance controls.'
        }
        category="video"
        categoryName={lang === 'es' ? 'Herramientas de Video' : 'Video Tools'}
        currentToolId="video-add-audio"
      />

      <ProcessingOverlay isProcessing={isProcessing} progress={progress} statusText="Mixing audio tracks and rendering..." />

      {resultBlob && videoFile ? (
        <ExportPanel
          resultBlob={resultBlob}
          fileName={`soundtrack_${videoFile.name}`}
          fileType="video"
          originalSize={videoFile.size}
          onReset={handleReset}
          suggestedTools={['video-trim', 'video-speed']}
        />
      ) : (
        <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-zinc-800 shadow-2xl space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* 1. Video File Input */}
            <div className="p-6 rounded-2xl bg-zinc-950/80 border border-zinc-800 flex flex-col items-center text-center">
              <div className="w-12 h-12 rounded-2xl bg-purple-500/10 text-purple-400 flex items-center justify-center mb-3">
                <Film className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-white text-sm mb-1">{lang === 'es' ? '1. Selecciona el Video' : '1. Select Video'}</h3>
              <p className="text-xs text-zinc-400 mb-4">{videoFile ? videoFile.name : 'MP4, WebM, MOV'}</p>
              <label className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold cursor-pointer">
                {videoFile ? (lang === 'es' ? 'Cambiar Video' : 'Change Video') : (lang === 'es' ? 'Subir Video' : 'Upload Video')}
                <input
                  type="file"
                  accept="video/*"
                  onChange={(e) => e.target.files && setVideoFile(e.target.files[0])}
                  className="hidden"
                />
              </label>
            </div>

            {/* 2. Audio File Input */}
            <div className="p-6 rounded-2xl bg-zinc-950/80 border border-zinc-800 flex flex-col items-center text-center">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-400 flex items-center justify-center mb-3">
                <Music className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-white text-sm mb-1">{lang === 'es' ? '2. Selecciona la Pista de Audio' : '2. Select Audio Track'}</h3>
              <p className="text-xs text-zinc-400 mb-4">{audioFile ? audioFile.name : 'MP3, WAV, M4A'}</p>
              <label className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold cursor-pointer">
                {audioFile ? (lang === 'es' ? 'Cambiar Audio' : 'Change Audio') : (lang === 'es' ? 'Subir Música' : 'Upload Music')}
                <input
                  type="file"
                  accept="audio/*"
                  onChange={(e) => e.target.files && setAudioFile(e.target.files[0])}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* Volume balance sliders */}
          {videoFile && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-zinc-950/80 rounded-2xl border border-zinc-850">
              <div>
                <div className="flex justify-between text-xs text-zinc-400 mb-1">
                  <span>{lang === 'es' ? 'Volumen del video original:' : 'Original video volume:'}</span>
                  <span className="font-mono text-purple-400">{Math.round(videoVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={2}
                  step={0.05}
                  value={videoVolume}
                  onChange={(e) => setVideoVolume(parseFloat(e.target.value))}
                  className="w-full accent-purple-500 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs text-zinc-400 mb-1">
                  <span>{lang === 'es' ? 'Volumen de música añadida:' : 'Added music volume:'}</span>
                  <span className="font-mono text-amber-400">{Math.round(audioVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={2}
                  step={0.05}
                  value={audioVolume}
                  onChange={(e) => setAudioVolume(parseFloat(e.target.value))}
                  className="w-full accent-amber-500 cursor-pointer"
                />
              </div>
            </div>
          )}

          {videoFile && (
            <div className="flex justify-end pt-2">
              <button
                onClick={handleProcess}
                className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-bold text-sm shadow-lg shadow-purple-600/30 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Music className="w-4 h-4" />
                {lang === 'es' ? 'Combinar Video y Audio' : 'Merge Video and Audio'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
