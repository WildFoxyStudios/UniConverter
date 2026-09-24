'use client';

import React, { useState, useRef } from 'react';
import { Video, Sparkles, Droplet, Play, Pause, RotateCcw, Sliders, Image as ImageIcon } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { processVideoChromaKey, ChromaKeyOptions } from '@/lib/video/chroma-key-engine';
import { useI18n } from '@/lib/i18n/context';

export default function VideoChromaKeyPage() {
  const { lang } = useI18n();
  const [file, setFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string>('');

  // Chroma presets: Green, Blue, Custom
  const [keyPreset, setKeyPreset] = useState<'green' | 'blue' | 'custom'>('green');
  const [customColorHex, setCustomColorHex] = useState<string>('#00FF00');

  const [similarity, setSimilarity] = useState<number>(0.35); // 0.1 to 0.7
  const [smoothness, setSmoothness] = useState<number>(0.12); // 0.01 to 0.3
  const [spillSuppression, setSpillSuppression] = useState<number>(0.6); // 0 to 1

  // Replacement background mode
  const [replacementType, setReplacementType] = useState<'transparent' | 'color'>('transparent');
  const [replaceColorHex, setReplaceColorHex] = useState<string>('#09090b');

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);

  const hexToRgb = (hex: string) => {
    const clean = hex.replace('#', '');
    const num = parseInt(clean, 16);
    return {
      r: (num >> 16) & 255,
      g: (num >> 8) & 255,
      b: num & 255,
    };
  };

  const getKeyColor = () => {
    if (keyPreset === 'green') return { r: 0, g: 255, b: 0 };
    if (keyPreset === 'blue') return { r: 0, g: 71, b: 187 };
    return hexToRgb(customColorHex);
  };

  const handleFileSelect = (selectedFile: File) => {
    setFile(selectedFile);
    const url = URL.createObjectURL(selectedFile);
    setVideoUrl(url);
  };

  const handleTogglePlay = () => {
    if (!videoRef.current) return;
    if (isPlaying) videoRef.current.pause();
    else videoRef.current.play();
    setIsPlaying(!isPlaying);
  };

  const handleProcess = async () => {
    if (!file) return;
    setIsProcessing(true);
    setProgress(5);

    try {
      const options: ChromaKeyOptions = {
        keyColor: getKeyColor(),
        similarity,
        smoothness,
        spillSuppression,
        replacement: replacementType === 'color' ? {
          type: 'color',
          color: replaceColorHex,
        } : {
          type: 'transparent',
        },
        onProgress: (p) => setProgress(p),
      };

      const outBlob = await processVideoChromaKey(file, options);
      setResultBlob(outBlob);
    } catch (err: unknown) {
      alert((lang === 'es' ? 'Error al procesar Chroma Key: ' : 'Error processing Chroma Key: ') + (err as Error).message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    setFile(null);
    setVideoUrl('');
    setResultBlob(null);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <ToolHeader
        title={lang === 'es' ? 'Chroma Key y Fondo de Video' : 'Video Chroma Key & Background'}
        description={
          lang === 'es'
            ? 'Elimina pantallas verdes, azules o fondos sólidos de tus videos y exporta con transparencia o nuevo color 100% en tu navegador.'
            : 'Remove green screen, blue screen, or solid background from videos with transparency or color replacement 100% in your browser.'
        }
        category="video"
        categoryName={lang === 'es' ? 'Herramientas de Video' : 'Video Tools'}
        currentToolId="video-chroma-key"
      />

      {resultBlob && file ? (
        <ExportPanel
          resultBlob={resultBlob}
          fileName={`${file.name.replace(/\.[^/.]+$/, '')}_chroma.webm`}
          fileType="video"
          originalSize={file.size}
          onReset={handleReset}
          suggestedTools={['video-trim', 'video-to-gif', 'video-compressor']}
        />
      ) : !file ? (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            onFileSelect={handleFileSelect}
            acceptedFormats={['video/mp4', 'video/webm', 'video/quicktime', '.mp4', '.webm', '.mov']}
            title={lang === 'es' ? 'Arrastra un video para aplicar Chroma Key' : 'Drop a video to apply Chroma Key'}
            subtitle={lang === 'es' ? 'Compatible con pantalla verde, azul o cualquier color de estudio' : 'Supports green screen, blue screen or any studio backdrop'}
            icon="video"
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start animate-in fade-in duration-200">
          {/* Video Player */}
          <div className="lg:col-span-7 flex flex-col items-center">
            <div
              className="relative w-full border border-zinc-800 rounded-3xl overflow-hidden shadow-2xl p-2 flex items-center justify-center min-h-[320px]"
              style={{
                backgroundImage: 'linear-gradient(45deg, #18181b 25%, transparent 25%), linear-gradient(-45deg, #18181b 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #18181b 75%), linear-gradient(-45deg, transparent 75%, #18181b 75%)',
                backgroundSize: '24px 24px',
                backgroundColor: '#09090b',
              }}
            >
              <video
                ref={videoRef}
                src={videoUrl}
                playsInline
                loop
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                className="max-h-[50vh] max-w-full rounded-2xl shadow-md object-contain"
              />
            </div>

            <div className="flex items-center gap-3 mt-4">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="px-5 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-xs flex items-center gap-2 transition cursor-pointer"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{isPlaying ? (lang === 'es' ? 'Pausar' : 'Pause') : (lang === 'es' ? 'Reproducir' : 'Play')}</span>
              </button>
            </div>
          </div>

          {/* Chroma Settings Controls */}
          <div className="lg:col-span-5 space-y-5 bg-zinc-900/80 border border-zinc-800 p-6 rounded-3xl backdrop-blur-xl">
            {/* Key Color Preset */}
            <div>
              <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2 block">
                {lang === 'es' ? 'Color de Pantalla a Recortar' : 'Key Screen Color'}
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setKeyPreset('green')}
                  className={`p-2.5 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                    keyPreset === 'green'
                      ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                      : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white'
                  }`}
                >
                  <span className="w-3 h-3 rounded-full bg-emerald-500 shrink-0" />
                  <span>{lang === 'es' ? 'Verde' : 'Green'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setKeyPreset('blue')}
                  className={`p-2.5 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                    keyPreset === 'blue'
                      ? 'border-blue-500 bg-blue-500/20 text-blue-300'
                      : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white'
                  }`}
                >
                  <span className="w-3 h-3 rounded-full bg-blue-500 shrink-0" />
                  <span>{lang === 'es' ? 'Azul' : 'Blue'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setKeyPreset('custom')}
                  className={`p-2.5 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                    keyPreset === 'custom'
                      ? 'border-indigo-500 bg-indigo-500/20 text-indigo-300'
                      : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white'
                  }`}
                >
                  <Droplet className="w-3 h-3 text-purple-400 shrink-0" />
                  <span>{lang === 'es' ? 'Color' : 'Custom'}</span>
                </button>
              </div>
            </div>

            {keyPreset === 'custom' && (
              <div className="p-3 rounded-2xl bg-zinc-950 border border-zinc-800 flex items-center justify-between">
                <span className="text-xs text-zinc-300 font-medium">
                  {lang === 'es' ? 'Color de Pantalla:' : 'Screen Color:'}
                </span>
                <input
                  type="color"
                  value={customColorHex}
                  onChange={(e) => setCustomColorHex(e.target.value)}
                  className="w-8 h-8 rounded-lg border border-zinc-700 bg-transparent cursor-pointer"
                />
              </div>
            )}

            {/* Similarity / Threshold Slider */}
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-zinc-400">{lang === 'es' ? 'Tolerancia de Color (Similitud)' : 'Color Similarity'}</span>
                <span className="text-white font-mono">{Math.round(similarity * 100)}%</span>
              </div>
              <input
                type="range"
                min="10"
                max="70"
                value={Math.round(similarity * 100)}
                onChange={(e) => setSimilarity(Number(e.target.value) / 100)}
                className="w-full accent-emerald-500 cursor-pointer"
              />
            </div>

            {/* Smoothness Slider */}
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-zinc-400">{lang === 'es' ? 'Suavizado de Bordes' : 'Edge Smoothness'}</span>
                <span className="text-white font-mono">{Math.round(smoothness * 100)}%</span>
              </div>
              <input
                type="range"
                min="1"
                max="30"
                value={Math.round(smoothness * 100)}
                onChange={(e) => setSmoothness(Number(e.target.value) / 100)}
                className="w-full accent-emerald-500 cursor-pointer"
              />
            </div>

            {/* Spill Suppression */}
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-zinc-400">{lang === 'es' ? 'Supresión de Reflejo Verde (Spill)' : 'Spill Suppression'}</span>
                <span className="text-white font-mono">{Math.round(spillSuppression * 100)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={Math.round(spillSuppression * 100)}
                onChange={(e) => setSpillSuppression(Number(e.target.value) / 100)}
                className="w-full accent-emerald-500 cursor-pointer"
              />
            </div>

            {/* Background Replacement */}
            <div className="p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-2">
              <span className="text-xs font-semibold text-zinc-400 block">
                {lang === 'es' ? 'Fondo Reemplazado:' : 'Replacement Background:'}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setReplacementType('transparent')}
                  className={`flex-1 py-2 px-2 text-[11px] rounded-lg font-bold border transition ${
                    replacementType === 'transparent'
                      ? 'border-indigo-500 bg-indigo-600/20 text-white'
                      : 'border-zinc-850 bg-zinc-900 text-zinc-400 hover:text-white'
                  }`}
                >
                  {lang === 'es' ? 'Transparente' : 'Transparent (WebM)'}
                </button>
                <button
                  type="button"
                  onClick={() => setReplacementType('color')}
                  className={`flex-1 py-2 px-2 text-[11px] rounded-lg font-bold border transition flex items-center justify-center gap-1.5 ${
                    replacementType === 'color'
                      ? 'border-indigo-500 bg-indigo-600/20 text-white'
                      : 'border-zinc-850 bg-zinc-900 text-zinc-400 hover:text-white'
                  }`}
                >
                  <span>{lang === 'es' ? 'Color Sólido' : 'Solid Color'}</span>
                  {replacementType === 'color' && (
                    <input
                      type="color"
                      value={replaceColorHex}
                      onChange={(e) => setReplaceColorHex(e.target.value)}
                      className="w-4 h-4 rounded cursor-pointer border border-zinc-700 bg-transparent"
                    />
                  )}
                </button>
              </div>
            </div>

            <div className="pt-2 border-t border-zinc-800 flex gap-2">
              <button
                type="button"
                onClick={handleReset}
                className="px-4 py-3 rounded-2xl border border-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-800 text-xs font-bold transition cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={handleProcess}
                disabled={isProcessing}
                className="flex-1 py-3.5 px-6 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs shadow-xl shadow-emerald-600/25 flex items-center justify-center gap-2 cursor-pointer transition hover:scale-[1.02]"
              >
                <Sparkles className="w-4 h-4" />
                <span>{lang === 'es' ? 'Renderizar Chroma Key' : 'Process Chroma Key'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <ProcessingOverlay isProcessing={isProcessing} progress={progress} />
    </div>
  );
}
