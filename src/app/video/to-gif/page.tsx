'use client';

import React, { useState, useRef } from 'react';
import { Sparkles, Film, Image as ImageIcon, Sliders, Scissors, RotateCcw, Type, Repeat } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { videoToGif, getVideoMetadata, VideoMetadata } from '@/lib/video/video-engine';
import { useI18n } from '@/lib/i18n/context';

export default function VideoToGifPage() {
  const { lang } = useI18n();
  const [file, setFile] = useState<File | null>(null);
  const [metadata, setMetadata] = useState<VideoMetadata | null>(null);

  // GIF parameters
  const [startSec, setStartSec] = useState<number>(0);
  const [endSec, setEndSec] = useState<number>(5);
  const [fps, setFps] = useState<number>(12);
  const [width, setWidth] = useState<number>(480);
  const [overlayText, setOverlayText] = useState<string>('');
  const [textPosition, setTextPosition] = useState<'top' | 'bottom'>('bottom');
  const [boomerang, setBoomerang] = useState<boolean>(false);

  // Processing state
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);

  const handleFileSelect = async (selectedFile: File) => {
    setFile(selectedFile);
    try {
      const meta = await getVideoMetadata(selectedFile);
      setMetadata(meta);
      setStartSec(0);
      setEndSec(Math.min(meta.duration, 6)); // default first 6 seconds
    } catch {
      // non-blocking
    }
  };

  const handleConvert = async () => {
    if (!file) return;
    setIsProcessing(true);
    setProgress(5);

    try {
      const gifBlob = await videoToGif(file, {
        startSec,
        endSec,
        fps,
        width,
        boomerang,
        textOverlay: overlayText.trim()
          ? {
              text: overlayText.trim(),
              position: textPosition,
            }
          : undefined,
        onProgress: (p) => setProgress(p),
      });
      setResultBlob(gifBlob);
    } catch (err: unknown) {
      console.error(err);
      alert(lang === 'es' ? 'Error al generar el GIF animado: ' + (err as Error).message : 'Error generating GIF: ' + (err as Error).message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setMetadata(null);
    setResultBlob(null);
    setProgress(0);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title={lang === 'es' ? 'Convertir Video a GIF' : 'Video to GIF'}
        description={
          lang === 'es'
            ? 'Crea GIFs animados a partir de tus videos con control de velocidad, duración y dimensiones.'
            : 'Turn any video segment into a lightweight, high-quality animated GIF with custom framerate and resolution.'
        }
        category="video"
        categoryName={lang === 'es' ? 'Herramientas de Video' : 'Video Tools'}
        currentToolId="video-to-gif"
      />

      <ProcessingOverlay
        isProcessing={isProcessing}
        progress={progress}
        statusText={
          lang === 'es'
            ? `Extrayendo fotogramas y cuantizando paleta GIF (${progress}%)...`
            : `Extracting frames and quantizing GIF palette (${progress}%)...`
        }
      />

      {!file && (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            onFileSelect={handleFileSelect}
            acceptedFormats={['video/mp4', 'video/webm', 'video/quicktime', '.mp4', '.webm', '.mov']}
            title={lang === 'es' ? 'Arrastra un video para convertirlo a GIF' : 'Drop a video to create a GIF'}
            subtitle={lang === 'es' ? 'Crea GIFs para Discord, WhatsApp y presentaciones' : 'Perfect for social media, Discord, and messaging'}
            icon="video"
          />
        </div>
      )}

      {file && !resultBlob && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
                <ImageIcon className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-white">{file.name}</h4>
                <p className="text-xs text-zinc-400">
                  {metadata ? `${metadata.width}x${metadata.height} • ${metadata.duration.toFixed(1)}s` : `${(file.size / 1024 / 1024).toFixed(2)} MB`}
                </p>
              </div>
            </div>
            <button onClick={handleReset} className="text-xs text-zinc-400 hover:text-white px-3 py-1.5 rounded-lg hover:bg-zinc-800">
              {lang === 'es' ? 'Cambiar Video' : 'Change Video'}
            </button>
          </div>

          {/* Configuration Panel */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Trim segment */}
            <div className="p-5 rounded-2xl bg-zinc-900/80 border border-zinc-800 space-y-4">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Scissors className="w-4 h-4 text-purple-400" />
                  {lang === 'es' ? 'Segmento a Convertir' : 'Trim Segment'}
                </label>
                <span className="text-xs font-mono text-purple-400 font-bold">
                  {(endSec - startSec).toFixed(1)}s {lang === 'es' ? 'de duración' : 'duration'}
                </span>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-zinc-400">
                  <span>{lang === 'es' ? 'Inicio:' : 'Start:'} {startSec.toFixed(1)}s</span>
                  <input
                    type="range"
                    min={0}
                    max={metadata ? metadata.duration : 60}
                    step={0.1}
                    value={startSec}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      setStartSec(val);
                      if (val >= endSec) setEndSec(Math.min(metadata?.duration || 60, val + 1));
                    }}
                    className="w-2/3 accent-purple-500"
                  />
                </div>

                <div className="flex items-center justify-between text-xs text-zinc-400">
                  <span>{lang === 'es' ? 'Fin:' : 'End:'} {endSec.toFixed(1)}s</span>
                  <input
                    type="range"
                    min={0}
                    max={metadata ? metadata.duration : 60}
                    step={0.1}
                    value={endSec}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      setEndSec(val);
                      if (val <= startSec) setStartSec(Math.max(0, val - 1));
                    }}
                    className="w-2/3 accent-purple-500"
                  />
                </div>
              </div>
            </div>

            {/* Quality and sizing */}
            <div className="p-5 rounded-2xl bg-zinc-900/80 border border-zinc-800 space-y-4">
              <label className="text-xs font-semibold text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                <Sliders className="w-4 h-4 text-purple-400" />
                {lang === 'es' ? 'Resolución y Fotogramas' : 'Resolution & Framerate'}
              </label>

              <div className="space-y-3">
                <div>
                  <span className="text-xs text-zinc-400 block mb-1.5">{lang === 'es' ? 'Ancho de Imagen:' : 'GIF Width:'}</span>
                  <div className="grid grid-cols-3 gap-2">
                    {[320, 480, 640].map((w) => (
                      <button
                        key={w}
                        onClick={() => setWidth(w)}
                        className={`py-2 px-1 text-xs rounded-xl border text-center font-medium transition ${
                          width === w
                            ? 'bg-purple-600/20 border-purple-500 text-purple-300 font-bold'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        {w}px
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-xs text-zinc-400 block mb-1.5">{lang === 'es' ? 'Fluidez (FPS):' : 'Framerate (FPS):'}</span>
                  <div className="grid grid-cols-3 gap-2">
                    {[10, 15, 20].map((rate) => (
                      <button
                        key={rate}
                        onClick={() => setFps(rate)}
                        className={`py-2 px-1 text-xs rounded-xl border text-center font-medium transition ${
                          fps === rate
                            ? 'bg-purple-600/20 border-purple-500 text-purple-300 font-bold'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        {rate} fps
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Pro Extras: Text Overlay & Boomerang */}
            <div className="md:col-span-2 p-5 rounded-2xl bg-zinc-900/80 border border-zinc-800 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-zinc-300 uppercase tracking-wider flex items-center gap-1.5 mb-2">
                  <Type className="w-4 h-4 text-purple-400" />
                  {lang === 'es' ? 'Texto / Subtítulo en el GIF (Opcional)' : 'Caption / Text Overlay (Optional)'}
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={overlayText}
                    onChange={(e) => setOverlayText(e.target.value)}
                    placeholder={lang === 'es' ? 'Ej: ¡MIRA ESTO!...' : 'e.g. WATCH THIS!...'}
                    className="flex-1 px-3.5 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500"
                  />
                  <div className="flex rounded-xl bg-zinc-950 border border-zinc-800 p-0.5">
                    <button
                      type="button"
                      onClick={() => setTextPosition('top')}
                      className={`px-2.5 py-1 text-[11px] rounded-lg font-medium transition ${
                        textPosition === 'top'
                          ? 'bg-purple-600/30 text-purple-300 font-bold'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {lang === 'es' ? 'Arriba' : 'Top'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setTextPosition('bottom')}
                      className={`px-2.5 py-1 text-[11px] rounded-lg font-medium transition ${
                        textPosition === 'bottom'
                          ? 'bg-purple-600/30 text-purple-300 font-bold'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {lang === 'es' ? 'Abajo' : 'Bottom'}
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-zinc-300 uppercase tracking-wider flex items-center gap-1.5 mb-2">
                  <Repeat className="w-4 h-4 text-purple-400" />
                  {lang === 'es' ? 'Bucle Boomerang (Ida y Vuelta)' : 'Boomerang Loop (Ping-Pong)'}
                </label>
                <label className="flex items-center gap-3 p-2.5 rounded-xl bg-zinc-950 border border-zinc-800 cursor-pointer hover:border-zinc-700 transition">
                  <input
                    type="checkbox"
                    checked={boomerang}
                    onChange={(e) => setBoomerang(e.target.checked)}
                    className="w-4 h-4 accent-purple-500 rounded cursor-pointer"
                  />
                  <div className="text-xs">
                    <span className="text-zinc-200 font-medium block">
                      {lang === 'es' ? 'Activar efecto Boomerang' : 'Enable Boomerang effect'}
                    </span>
                    <span className="text-zinc-500 text-[11px]">
                      {lang === 'es'
                        ? 'Reproduce hacia adelante y luego en reversa en bucle infinito'
                        : 'Plays forward then reverse for seamless repeating loops'}
                    </span>
                  </div>
                </label>
              </div>
            </div>
          </div>

          <div className="pt-4 flex justify-end">
            <button
              onClick={handleConvert}
              disabled={isProcessing}
              className="flex items-center gap-2 px-8 py-3.5 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-sm shadow-xl shadow-purple-600/25 transition cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>{lang === 'es' ? 'Crear GIF Animado' : 'Generate Animated GIF'}</span>
            </button>
          </div>
        </div>
      )}

      {resultBlob && file && (
        <ExportPanel
          resultBlob={resultBlob}
          fileName={`${file.name.replace(/\.[^/.]+$/, '')}.gif`}
          fileType="image"
          originalSize={file.size}
          onReset={handleReset}
          suggestedTools={['converters', 'video-trim']}
        />
      )}
    </div>
  );
}
