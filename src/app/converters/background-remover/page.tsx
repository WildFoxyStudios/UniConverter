'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, Sliders, Droplet, Download, RotateCcw, Eye, ShieldCheck } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { removeImageBackground, BackgroundRemovalOptions } from '@/lib/image/background-removal-engine';
import { useI18n } from '@/lib/i18n/context';

export default function BackgroundRemoverPage() {
  const { lang } = useI18n();
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');

  const [mode, setMode] = useState<'white' | 'dark' | 'color' | 'flood'>('white');
  const [keyColorHex, setKeyColorHex] = useState<string>('#FFFFFF');
  const [tolerance, setTolerance] = useState<number>(18);
  const [feather, setFeather] = useState<number>(8);

  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);

  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const originalImageRef = useRef<HTMLImageElement | null>(null);

  const hexToRgb = (hex: string) => {
    const clean = hex.replace('#', '');
    const num = parseInt(clean, 16);
    return {
      r: (num >> 16) & 255,
      g: (num >> 8) & 255,
      b: num & 255,
    };
  };

  const handleFileSelect = (selectedFile: File) => {
    setFile(selectedFile);
    const url = URL.createObjectURL(selectedFile);
    setPreviewUrl(url);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      originalImageRef.current = img;
      updateLivePreview();
    };
    img.src = url;
  };

  const updateLivePreview = () => {
    const canvas = previewCanvasRef.current;
    const img = originalImageRef.current;
    if (!canvas || !img) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Draw scaled down preview for real-time responsiveness
    const maxDim = 800;
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);

    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  };

  const handleProcess = async () => {
    if (!file) return;
    setIsProcessing(true);
    setProgress(20);

    try {
      const options: BackgroundRemovalOptions = {
        mode,
        tolerance,
        feather,
        keyColor: mode === 'color' ? hexToRgb(keyColorHex) : undefined,
      };

      setProgress(50);
      const transparentBlob = await removeImageBackground(file, options);
      setProgress(100);
      setResultBlob(transparentBlob);
    } catch (err: unknown) {
      alert((lang === 'es' ? 'Error al eliminar fondo: ' : 'Error removing background: ') + (err as Error).message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(null);
    setPreviewUrl('');
    setResultBlob(null);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <ToolHeader
        title={lang === 'es' ? 'Eliminar Fondo de Imagen' : 'Remove Image Background'}
        description={
          lang === 'es'
            ? 'Elimina fondos blancos, oscuros o de color con precisión, suavizado de bordes y exportación en PNG transparente 100% en tu navegador.'
            : 'Remove white, dark, or solid color backgrounds with edge feathering and transparent PNG export 100% in your browser.'
        }
        category="converters"
        categoryName={lang === 'es' ? 'Conversores' : 'Converters'}
        currentToolId="background-remover"
      />

      {resultBlob && file ? (
        <ExportPanel
          resultBlob={resultBlob}
          fileName={`${file.name.replace(/\.[^/.]+$/, '')}_nobg.png`}
          fileType="image"
          originalSize={file.size}
          onReset={handleReset}
          suggestedTools={['image-compressor', 'image-crop', 'favicon-generator']}
        />
      ) : !file ? (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            onFileSelect={handleFileSelect}
            acceptedFormats={['image/jpeg', 'image/png', 'image/webp', '.jpg', '.jpeg', '.png', '.webp']}
            title={lang === 'es' ? 'Arrastra una imagen para eliminar su fondo' : 'Drop an image to remove its background'}
            subtitle={lang === 'es' ? 'Ideal para logos, firmas, fotos de producto e ilustraciones' : 'Great for logos, signatures, product shots & illustrations'}
            icon="universal"
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start animate-in fade-in duration-200">
          {/* Visual Preview with Checkerboard Background */}
          <div className="lg:col-span-7 flex flex-col items-center">
            <div
              className="w-full border border-zinc-750 rounded-3xl overflow-hidden shadow-2xl p-4 flex items-center justify-center min-h-[360px]"
              style={{
                backgroundImage: 'linear-gradient(45deg, #18181b 25%, transparent 25%), linear-gradient(-45deg, #18181b 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #18181b 75%), linear-gradient(-45deg, transparent 75%, #18181b 75%)',
                backgroundSize: '24px 24px',
                backgroundPosition: '0 0, 0 12px, 12px -12px, -12px 0px',
                backgroundColor: '#09090b',
              }}
            >
              <canvas
                ref={previewCanvasRef}
                className="max-h-[55vh] max-w-full object-contain rounded-2xl shadow-lg"
              />
            </div>
          </div>

          {/* Controls Sidebar */}
          <div className="lg:col-span-5 space-y-5 bg-zinc-900/80 border border-zinc-800 p-6 rounded-3xl backdrop-blur-xl">
            <div>
              <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2 block">
                {lang === 'es' ? 'Modo de Eliminación' : 'Removal Mode'}
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMode('white')}
                  className={`p-3 rounded-xl border text-xs font-bold transition flex items-center gap-2 ${
                    mode === 'white'
                      ? 'border-indigo-500 bg-indigo-600/20 text-white'
                      : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white'
                  }`}
                >
                  <span className="w-3.5 h-3.5 rounded-full bg-white border border-zinc-400 shrink-0" />
                  <span>{lang === 'es' ? 'Fondo Blanco' : 'White Background'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setMode('dark')}
                  className={`p-3 rounded-xl border text-xs font-bold transition flex items-center gap-2 ${
                    mode === 'dark'
                      ? 'border-indigo-500 bg-indigo-600/20 text-white'
                      : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white'
                  }`}
                >
                  <span className="w-3.5 h-3.5 rounded-full bg-zinc-950 border border-zinc-700 shrink-0" />
                  <span>{lang === 'es' ? 'Fondo Oscuro' : 'Dark Background'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setMode('color')}
                  className={`p-3 rounded-xl border text-xs font-bold transition flex items-center gap-2 col-span-2 ${
                    mode === 'color'
                      ? 'border-indigo-500 bg-indigo-600/20 text-white'
                      : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white'
                  }`}
                >
                  <Droplet className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{lang === 'es' ? 'Color Personalizado (Gotero / Selector)' : 'Custom Color Key'}</span>
                </button>
              </div>
            </div>

            {mode === 'color' && (
              <div className="p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800 flex items-center justify-between">
                <span className="text-xs text-zinc-300 font-medium">
                  {lang === 'es' ? 'Color a Recortar:' : 'Color to Remove:'}
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={keyColorHex}
                    onChange={(e) => setKeyColorHex(e.target.value)}
                    className="w-8 h-8 rounded-lg border border-zinc-700 bg-transparent cursor-pointer"
                  />
                  <span className="text-xs font-mono text-zinc-300">{keyColorHex.toUpperCase()}</span>
                </div>
              </div>
            )}

            {/* Tolerance Slider */}
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-zinc-400 font-medium">{lang === 'es' ? 'Tolerancia de Color' : 'Color Tolerance'}</span>
                <span className="text-white font-mono">{tolerance}%</span>
              </div>
              <input
                type="range"
                min="1"
                max="80"
                value={tolerance}
                onChange={(e) => setTolerance(Number(e.target.value))}
                className="w-full accent-indigo-500 cursor-pointer"
              />
              <span className="text-[11px] text-zinc-500 block mt-1">
                {lang === 'es'
                  ? 'Mayor valor elimina sombras y variaciones del fondo.'
                  : 'Higher values remove shadows and subtle background shifts.'}
              </span>
            </div>

            {/* Edge Feathering Slider */}
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-zinc-400 font-medium">{lang === 'es' ? 'Suavizado de Bordes' : 'Edge Feathering'}</span>
                <span className="text-white font-mono">{feather}px</span>
              </div>
              <input
                type="range"
                min="0"
                max="30"
                value={feather}
                onChange={(e) => setFeather(Number(e.target.value))}
                className="w-full accent-indigo-500 cursor-pointer"
              />
              <span className="text-[11px] text-zinc-500 block mt-1">
                {lang === 'es'
                  ? 'Difumina el recorte para evitar bordes pixelados.'
                  : 'Softens boundaries to eliminate jagged pixel edges.'}
              </span>
            </div>

            <div className="pt-3 border-t border-zinc-800 flex gap-3">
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
                className="flex-1 py-3.5 px-6 rounded-2xl bg-gradient-to-r from-purple-600 via-indigo-600 to-teal-500 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs shadow-xl shadow-indigo-600/25 flex items-center justify-center gap-2 cursor-pointer transition hover:scale-[1.02]"
              >
                <Sparkles className="w-4 h-4" />
                <span>{lang === 'es' ? 'Recortar y Quitar Fondo' : 'Cut & Remove Background'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <ProcessingOverlay isProcessing={isProcessing} progress={progress} />
    </div>
  );
}
