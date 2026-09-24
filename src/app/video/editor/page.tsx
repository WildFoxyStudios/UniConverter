'use client';

import React, { useState, useRef } from 'react';
import { Film, Music, Type, Play, Pause, RotateCcw, Plus, Scissors, Download, Sparkles } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { processVideo, getVideoMetadata } from '@/lib/video/video-engine';
import { formatTime } from '@/lib/audio/audio-engine';
import { useI18n } from '@/lib/i18n/context';

export default function VideoEditorPage() {
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string>('');
  const [duration, setDuration] = useState<number>(10);
  const [startTime, setStartTime] = useState<number>(0);
  const [endTime, setEndTime] = useState<number>(10);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [overlayText, setOverlayText] = useState<string>('');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const { lang } = useI18n();

  const handleVideoSelect = async (file: File) => {
    setVideoFile(file);
    const url = URL.createObjectURL(file);
    setVideoUrl(url);

    try {
      const meta = await getVideoMetadata(file);
      setDuration(meta.duration);
      setStartTime(0);
      setEndTime(meta.duration);
    } catch {
      // fallback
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

  const handleExport = async () => {
    if (!videoFile) return;
    setIsProcessing(true);
    setProgress(0);

    try {
      const edited = await processVideo(videoFile, {
        startSec: startTime,
        endSec: endTime,
        textOverlay: overlayText
          ? {
              text: overlayText,
              fontSize: 36,
              color: '#ffffff',
              position: 'bottom',
              background: true,
            }
          : undefined,
        onProgress: setProgress,
      });
      setResultBlob(edited);
    } catch (err: unknown) {
      alert('Error rendering video: ' + (err as Error).message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    setVideoFile(null);
    setVideoUrl('');
    setResultBlob(null);
    setOverlayText('');
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title={lang === 'es' ? 'Editor de Video Online' : 'Online Video Editor'}
        description={
          lang === 'es'
            ? 'Editor de video completo con línea de tiempo, recorte de clips, y superposición de títulos en el navegador.'
            : 'Complete timeline video editor to arrange clips, trim sequences, and overlay titles directly in your browser.'
        }
        category="video"
        categoryName={lang === 'es' ? 'Herramientas de Video' : 'Video Tools'}
        currentToolId="video-editor"
      />

      <ProcessingOverlay isProcessing={isProcessing} progress={progress} statusText="Rendering video composition..." />

      {resultBlob && videoFile ? (
        <ExportPanel
          resultBlob={resultBlob}
          fileName={`edited_${videoFile.name}`}
          fileType="video"
          originalSize={videoFile.size}
          onReset={handleReset}
          suggestedTools={['video-crop', 'video-speed', 'audio-converter']}
        />
      ) : !videoFile ? (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            onFileSelected={handleVideoSelect}
            acceptedExtensions="video/*,.mp4,.webm,.mov"
            title={lang === 'es' ? 'Selecciona un video para editar' : 'Select a video to edit'}
            subtitle={lang === 'es' ? 'Abre el editor multipista en tu navegador' : 'Open the multi-track editor in your browser'}
            icon="video"
          />
        </div>
      ) : (
        <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-zinc-800 shadow-2xl space-y-6">
          {/* Main Stage Preview */}
          <div className="rounded-2xl overflow-hidden bg-black max-h-[460px] flex items-center justify-center relative">
            <video
              ref={videoRef}
              src={videoUrl}
              onTimeUpdate={() => {
                if (videoRef.current) {
                  setCurrentTime(videoRef.current.currentTime);
                  if (videoRef.current.currentTime >= endTime) {
                    videoRef.current.pause();
                    setIsPlaying(false);
                  }
                }
              }}
              className="max-h-[460px] w-auto mx-auto rounded-xl"
            />

            {overlayText && (
              <div className="absolute bottom-8 inset-x-0 flex justify-center pointer-events-none px-6">
                <span className="bg-black/70 backdrop-blur-md px-4 py-1.5 rounded-xl text-white font-bold text-lg shadow-lg">
                  {overlayText}
                </span>
              </div>
            )}

            <button
              onClick={togglePlay}
              className="absolute inset-0 m-auto w-16 h-16 rounded-full bg-black/50 hover:bg-black/70 backdrop-blur-sm border border-white/20 text-white flex items-center justify-center cursor-pointer transition-all hover:scale-105"
            >
              {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 ml-1" />}
            </button>
          </div>

          {/* Multi-track Timeline */}
          <div className="bg-zinc-950/90 rounded-2xl p-5 border border-zinc-850 space-y-4">
            <div className="flex items-center justify-between text-xs text-zinc-400 font-mono">
              <span className="text-purple-400 font-bold">Timeline</span>
              <span>
                {formatTime(currentTime)} / {formatTime(duration)}
              </span>
            </div>

            {/* Video Track */}
            <div className="p-3 rounded-xl bg-zinc-900 border border-purple-500/30">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="flex items-center gap-1.5 text-purple-400 font-semibold">
                  <Film className="w-3.5 h-3.5" /> {lang === 'es' ? 'Pista de Video' : 'Video Track'}
                </span>
                <span className="font-mono text-zinc-400">
                  {formatTime(startTime)} - {formatTime(endTime)} ({formatTime(endTime - startTime)})
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-[10px] text-zinc-500 block mb-1">Start Trim (s)</span>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(0, endTime - 1)}
                    step={0.1}
                    value={startTime}
                    onChange={(e) => setStartTime(parseFloat(e.target.value))}
                    className="w-full accent-purple-500 cursor-pointer"
                  />
                </div>
                <div>
                  <span className="text-[10px] text-zinc-500 block mb-1">End Trim (s)</span>
                  <input
                    type="range"
                    min={startTime + 1}
                    max={duration}
                    step={0.1}
                    value={endTime}
                    onChange={(e) => setEndTime(parseFloat(e.target.value))}
                    className="w-full accent-purple-500 cursor-pointer"
                  />
                </div>
              </div>
            </div>

            {/* Text Overlay Track */}
            <div className="p-3 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center gap-3">
              <Type className="w-4 h-4 text-indigo-400 flex-shrink-0" />
              <input
                type="text"
                value={overlayText}
                onChange={(e) => setOverlayText(e.target.value)}
                placeholder={lang === 'es' ? 'Añadir texto o título al video...' : 'Add overlay title or caption...'}
                className="w-full bg-transparent text-sm text-white placeholder-zinc-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
            <button
              onClick={handleReset}
              className="w-full sm:w-auto px-5 py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-800 text-sm font-medium transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              {lang === 'es' ? 'Cambiar Video' : 'Change Video'}
            </button>

            <button
              onClick={handleExport}
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-bold text-sm shadow-lg shadow-purple-600/30 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              {lang === 'es' ? 'Exportar y Renderizar Video' : 'Render & Export Video'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
