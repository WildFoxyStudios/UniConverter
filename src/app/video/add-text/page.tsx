'use client';

import React, { useState, useRef } from 'react';
import { Type, Play, Pause, RotateCcw } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { processVideo } from '@/lib/video/video-engine';
import { notifyFailure } from '@/lib/ui/notify';

export default function VideoAddTextPage() {
  const [file, setFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string>('');
  const [text, setText] = useState<string>('Mi Título de Video');
  const [fontSize, setFontSize] = useState<number>(36);
  const [color, setColor] = useState<string>('#ffffff');
  const [position, setPosition] = useState<'top' | 'middle' | 'bottom'>('bottom');
  const [background, setBackground] = useState<boolean>(true);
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
  };

  const handleProcess = async () => {
    if (!file) return;
    setIsProcessing(true);
    setProgress(0);
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const processed = await processVideo(file, {
        textOverlay: {
          text,
          fontSize,
          color,
          position,
          background,
        },
        onProgress: setProgress,
        signal: controller.signal,
      });
      setResultBlob(processed);
    } catch (err: unknown) {
      if ((err as Error).message !== 'Operación cancelada') {
        notifyFailure('No se pudo añadir el texto.', 'Could not add the text.', err);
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

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title="Añadir Texto al Video"
        description="Superpón títulos, subtítulos o marcas de agua con estilos, tamaños y posiciones personalizadas."
        category="video"
        categoryName="Herramientas de Video"
        currentToolId="video-add-text"
      />

      <ProcessingOverlay
        isProcessing={isProcessing}
        progress={progress}
        statusText="Renderizando títulos y marcos en el video..."
        onCancel={() => {
          abortControllerRef.current?.abort();
          setIsProcessing(false);
        }}
      />

      {resultBlob && file ? (
        <ExportPanel
          resultBlob={resultBlob}
          fileName={`con_texto_${file.name}`}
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
            title={{ es: 'Selecciona o arrastra el video para añadir texto', en: 'Choose or drop a video to add text' }}
            subtitle={{ es: 'Títulos, subtítulos y marcas de agua sobre el video', en: 'Titles, captions and watermarks on top of the video' }}
            icon="video"
          />
        </div>
      ) : (
        <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-zinc-800 shadow-2xl">
          {/* Video Preview with Live Text Overlay */}
          <div className="rounded-2xl overflow-hidden bg-black max-h-[440px] flex items-center justify-center relative mb-6">
            <video
              ref={videoRef}
              src={videoUrl}
              loop
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              className="max-h-[440px] w-auto mx-auto rounded-xl block"
            />

            {/* Live Text Overlay Preview */}
            <div
              className={`absolute inset-x-0 flex justify-center pointer-events-none px-6 ${
                position === 'top' ? 'top-8' : position === 'middle' ? 'top-1/2 -translate-y-1/2' : 'bottom-8'
              }`}
            >
              <span
                style={{
                  fontSize: `${fontSize}px`,
                  color,
                  backgroundColor: background ? 'rgba(0,0,0,0.65)' : 'transparent',
                }}
                className="font-bold px-4 py-1.5 rounded-xl shadow-lg transition-all text-center max-w-full truncate"
              >
                {text || 'Tu Texto Aquí'}
              </span>
            </div>

            <button
              onClick={togglePlay}
              className="absolute bottom-4 left-4 p-3 rounded-xl bg-black/60 hover:bg-black/80 backdrop-blur-md border border-white/20 text-white flex items-center justify-center cursor-pointer z-20"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
          </div>

          {/* Text Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4 bg-zinc-950/80 rounded-2xl border border-zinc-850 mb-6">
            <div className="sm:col-span-2">
              <label className="text-xs text-zinc-400 block mb-1">Texto a mostrar:</label>
              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="text-xs text-zinc-400 block mb-1">Posición:</label>
              <select
                value={position}
                onChange={(e) => setPosition(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white focus:outline-none cursor-pointer"
              >
                <option value="top">Superior</option>
                <option value="middle">Centro</option>
                <option value="bottom">Inferior</option>
              </select>
            </div>

            <div>
              <label className="text-xs text-zinc-400 block mb-1">Tamaño: {fontSize}px</label>
              <input
                type="range"
                min={16}
                max={72}
                value={fontSize}
                onChange={(e) => setFontSize(parseInt(e.target.value, 10))}
                className="w-full h-2 bg-zinc-800 rounded-lg cursor-pointer accent-purple-500 mt-2"
              />
            </div>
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
              <Type className="w-4 h-4" />
              Incrustar Texto y Guardar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
