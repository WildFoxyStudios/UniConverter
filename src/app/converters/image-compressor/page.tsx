'use client';

import React, { useState, useEffect } from 'react';
import { Minimize2, Image as ImageIcon, Sliders, ArrowDownRight, Sparkles, Check, ZoomIn } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { compressImage } from '@/lib/image/image-engine';
import { useI18n } from '@/lib/i18n/context';

export default function ImageCompressorPage() {
  const { lang } = useI18n();
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [quality, setQuality] = useState<number>(0.75);
  const [maxDimension, setMaxDimension] = useState<number | undefined>(undefined);

  // Compression results
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [sliderPos, setSliderPos] = useState<number>(50);
  const [zoomScale, setZoomScale] = useState<1 | 2 | 4>(1);
  const [mouseCoords, setMouseCoords] = useState<{ x: number; y: number; relX: number; relY: number } | null>(null);
  const [compressedPreviewUrl, setCompressedPreviewUrl] = useState<string | null>(null);
  const [result, setResult] = useState<{
    blob: Blob;
    originalSize: number;
    newSize: number;
    savingsPercent: number;
    width: number;
    height: number;
    fileName: string;
  } | null>(null);

  const handleFileSelect = (selectedFile: File) => {
    setFile(selectedFile);
    setPreviewUrl(URL.createObjectURL(selectedFile));
    setResult(null);
    setCompressedPreviewUrl(null);
  };

  const handleCompress = async () => {
    if (!file) return;
    setIsProcessing(true);

    try {
      const res = await compressImage(file, file.name, quality, maxDimension);
      setResult(res);
      setCompressedPreviewUrl(URL.createObjectURL(res.blob));
    } catch (err: unknown) {
      console.error(err);
      alert(lang === 'es' ? 'Error al comprimir la imagen: ' + (err as Error).message : 'Error compressing image: ' + (err as Error).message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    if (compressedPreviewUrl) URL.revokeObjectURL(compressedPreviewUrl);
    setFile(null);
    setPreviewUrl(null);
    setCompressedPreviewUrl(null);
    setResult(null);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title={lang === 'es' ? 'Compresor de Imágenes' : 'Image Compressor'}
        description={
          lang === 'es'
            ? 'Reduce el peso en KB/MB de imágenes PNG, JPG y WebP manteniendo nitidez visual en tu navegador.'
            : 'Compress and optimize JPG, PNG, and WebP images to drastically reduce file sizes while preserving visual quality.'
        }
        category="converters"
        categoryName={lang === 'es' ? 'Conversores' : 'Converters'}
        currentToolId="image-compressor"
      />

      <ProcessingOverlay
        isProcessing={isProcessing}
        progress={70}
        statusText={
          lang === 'es'
            ? 'Comprimiendo imagen con Canvas 2D...'
            : 'Compressing image with Canvas 2D...'
        }
      />

      {!file && (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            onFileSelect={handleFileSelect}
            acceptedFormats={['image/jpeg', 'image/png', 'image/webp', '.jpg', '.jpeg', '.png', '.webp']}
            title={lang === 'es' ? 'Arrastra una imagen para comprimir' : 'Drop an image to compress'}
            subtitle={lang === 'es' ? 'Reduce hasta un 80% del peso sin perder calidad visual' : 'Save up to 80% file size without visual quality loss'}
            icon="universal"
          />
        </div>
      )}

      {file && !result && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400">
                <ImageIcon className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-white">{file.name}</h4>
                <p className="text-xs text-zinc-400">
                  {lang === 'es' ? 'Tamaño original:' : 'Original size:'} {(file.size / 1024).toFixed(1)} KB
                </p>
              </div>
            </div>
            <button onClick={handleReset} className="text-xs text-zinc-400 hover:text-white px-3 py-1.5 rounded-lg hover:bg-zinc-800">
              {lang === 'es' ? 'Cambiar Imagen' : 'Change Image'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Compression quality controls */}
            <div className="p-5 rounded-2xl bg-zinc-900/80 border border-zinc-800 space-y-4">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">
                  {lang === 'es' ? 'Nivel de Calidad Objetivo' : 'Target Quality'}
                </label>
                <span className="text-xs font-mono text-teal-400 font-bold">{Math.round(quality * 100)}%</span>
              </div>

              <input
                type="range"
                min={0.2}
                max={0.95}
                step={0.05}
                value={quality}
                onChange={(e) => setQuality(parseFloat(e.target.value))}
                className="w-full accent-teal-500"
              />

              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                {[
                  { q: 0.85, label: lang === 'es' ? 'Alta (85%)' : 'High (85%)' },
                  { q: 0.70, label: lang === 'es' ? 'Equilibrada (70%)' : 'Balanced (70%)' },
                  { q: 0.50, label: lang === 'es' ? 'Máxima (50%)' : 'Max Saving (50%)' },
                ].map((item) => (
                  <button
                    key={item.q}
                    onClick={() => setQuality(item.q)}
                    className={`py-2 px-1 rounded-xl border transition ${
                      quality === item.q
                        ? 'bg-teal-500/20 border-teal-500 text-teal-300 font-bold'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Resize scaling */}
            <div className="p-5 rounded-2xl bg-zinc-900/80 border border-zinc-800 space-y-4">
              <label className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">
                {lang === 'es' ? 'Escalado Opcional' : 'Optional Max Width'}
              </label>

              <div className="grid grid-cols-4 gap-2">
                {[
                  { label: 'Original', val: undefined },
                  { label: '1920px', val: 1920 },
                  { label: '1280px', val: 1280 },
                  { label: '800px', val: 800 },
                ].map((dim) => (
                  <button
                    key={dim.label}
                    onClick={() => setMaxDimension(dim.val)}
                    className={`py-2 px-1 text-xs rounded-xl border text-center transition ${
                      maxDimension === dim.val
                        ? 'bg-teal-500/20 border-teal-500 text-teal-300 font-bold'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {dim.label}
                  </button>
                ))}
              </div>

              <p className="text-xs text-zinc-400">
                {lang === 'es'
                  ? 'Redimensionar imágenes excesivamente grandes reduce drásticamente el peso del archivo.'
                  : 'Downscaling ultra high-resolution photos yields the largest file size reductions.'}
              </p>
            </div>
          </div>

          <div className="pt-4 flex justify-end">
            <button
              onClick={handleCompress}
              disabled={isProcessing}
              className="flex items-center gap-2 px-8 py-3.5 rounded-2xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white font-bold text-sm shadow-xl shadow-teal-600/25 transition cursor-pointer"
            >
              <Minimize2 className="w-4 h-4" />
              <span>{lang === 'es' ? 'Comprimir Imagen' : 'Compress Image'}</span>
            </button>
          </div>
        </div>
      )}

      {result && file && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Savings banner */}
          <div className="p-6 rounded-3xl bg-gradient-to-r from-emerald-950/40 via-teal-950/20 to-zinc-900 border border-emerald-500/30 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 font-black text-lg">
                -{result.savingsPercent}%
              </div>
              <div>
                <h3 className="text-base font-bold text-white">
                  {lang === 'es' ? '¡Imagen comprimida con éxito!' : 'Image compressed successfully!'}
                </h3>
                <p className="text-xs text-zinc-300">
                  {lang === 'es' ? 'Ahorro conseguido:' : 'Saved:'}{' '}
                  <strong className="text-emerald-400">
                    {((result.originalSize - result.newSize) / 1024).toFixed(1)} KB
                  </strong>{' '}
                  ({(result.originalSize / 1024).toFixed(1)} KB → {(result.newSize / 1024).toFixed(1)} KB)
                </p>
              </div>
            </div>
          </div>

          {/* Interactive Before / After Split Slider with Magnifier Loupe */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-zinc-400">
              <span className="flex items-center gap-1.5 text-zinc-300">
                <Sparkles className="w-3.5 h-3.5 text-teal-400" />
                <span>{lang === 'es' ? 'Comparador Visual Antes / Después' : 'Visual Before / After Inspector'}</span>
              </span>

              {/* Zoom Loupe Switcher */}
              <div className="flex items-center gap-1 bg-zinc-900/90 border border-zinc-700/60 p-1 rounded-xl">
                <span className="text-[11px] text-zinc-400 px-2 flex items-center gap-1">
                  <ZoomIn className="w-3 h-3 text-teal-400" />
                  {lang === 'es' ? 'Lupa:' : 'Zoom:'}
                </span>
                {([1, 2, 4] as const).map((z) => (
                  <button
                    key={z}
                    type="button"
                    onClick={() => setZoomScale(z)}
                    className={`px-2.5 py-1 text-xs rounded-lg font-bold transition-all ${
                      zoomScale === z
                        ? 'bg-teal-500 text-zinc-950 shadow-md'
                        : 'text-zinc-300 hover:text-white hover:bg-zinc-800'
                    }`}
                  >
                    {z === 1 ? '1x' : `${z}x`}
                  </button>
                ))}
              </div>
            </div>

            <div
              className="relative w-full max-h-[55vh] aspect-video border border-zinc-700/80 rounded-3xl overflow-hidden select-none bg-zinc-950 flex items-center justify-center shadow-2xl cursor-crosshair"
              onPointerMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;
                const relX = Math.max(0, Math.min(100, (x / rect.width) * 100));
                const relY = Math.max(0, Math.min(100, (y / rect.height) * 100));
                if (e.buttons === 1) {
                  setSliderPos(relX);
                }
                setMouseCoords({ x, y, relX, relY });
              }}
              onPointerDown={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;
                const relX = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
                const relY = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
                setSliderPos(relX);
                setMouseCoords({ x, y, relX, relY });
              }}
              onPointerLeave={() => setMouseCoords(null)}
            >
              {/* After (Compressed Image) as Base */}
              {compressedPreviewUrl && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={compressedPreviewUrl}
                  alt="Compressed"
                  className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                />
              )}

              {/* Before (Original Image) with Clip-Path */}
              {previewUrl && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={previewUrl}
                  alt="Original"
                  className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                  style={{
                    clipPath: `polygon(0 0, ${sliderPos}% 0, ${sliderPos}% 100%, 0 100%)`,
                  }}
                />
              )}

              {/* Splitter Divider Line */}
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-white shadow-2xl pointer-events-none z-10"
                style={{ left: `${sliderPos}%` }}
              >
                <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-white text-zinc-900 font-bold text-xs shadow-xl flex items-center justify-center">
                  ↔
                </div>
              </div>

              {/* Badges */}
              <div className="absolute top-3 left-3 px-2.5 py-1 rounded-xl bg-black/70 backdrop-blur-md text-white text-[11px] font-bold tracking-wide z-20 pointer-events-none">
                {lang === 'es' ? 'Original' : 'Original'}
              </div>
              <div className="absolute top-3 right-3 px-2.5 py-1 rounded-xl bg-teal-600/80 backdrop-blur-md text-white text-[11px] font-bold tracking-wide z-20 pointer-events-none">
                {lang === 'es' ? 'Comprimida (-' + result.savingsPercent + '%)' : 'Compressed (-' + result.savingsPercent + '%)'}
              </div>

              {/* Floating Magnifier Loupe */}
              {zoomScale > 1 && mouseCoords && (
                <div
                  className="absolute pointer-events-none z-30 w-36 h-36 rounded-full border-2 border-teal-400 bg-zinc-950 shadow-[0_0_25px_rgba(45,212,191,0.5)] overflow-hidden"
                  style={{
                    left: `${mouseCoords.x - 72}px`,
                    top: `${mouseCoords.y - 72}px`,
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={mouseCoords.relX < sliderPos ? previewUrl! : compressedPreviewUrl!}
                    alt="Zoom Inspector"
                    className="absolute max-w-none pointer-events-none"
                    style={{
                      width: `${zoomScale * 100}%`,
                      height: `${zoomScale * 100}%`,
                      objectFit: 'contain',
                      left: `${-mouseCoords.relX * (zoomScale - 1)}%`,
                      top: `${-mouseCoords.relY * (zoomScale - 1)}%`,
                    }}
                  />
                  <div className="absolute bottom-1 inset-x-0 mx-auto w-fit px-1.5 py-0.5 rounded bg-black/80 backdrop-blur text-[9px] font-mono text-teal-300 font-bold tracking-wider">
                    {zoomScale}x • {mouseCoords.relX < sliderPos ? (lang === 'es' ? 'Original' : 'Original') : (lang === 'es' ? 'Comprimida' : 'Compressed')}
                  </div>
                </div>
              )}
            </div>
          </div>

          <ExportPanel
            resultBlob={result.blob}
            fileName={result.fileName}
            fileType="image"
            originalSize={result.originalSize}
            onReset={handleReset}
            suggestedTools={['converters', 'image-crop', 'photo-filters']}
          />
        </div>
      )}
    </div>
  );
}
