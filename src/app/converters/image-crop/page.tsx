'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Crop as CropIcon,
  RotateCw,
  FlipHorizontal,
  FlipVertical,
  Check,
  Maximize2,
  Sliders,
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { transformImage, CropArea } from '@/lib/image/image-crop-engine';
import { useI18n } from '@/lib/i18n/context';

interface AspectPreset {
  id: string;
  name: string;
  ratio: number | null; // width / height or null for free
}

const PRESETS: AspectPreset[] = [
  { id: 'free', name: 'Free', ratio: null },
  { id: '1-1', name: '1:1 (Square)', ratio: 1 },
  { id: '9-16', name: '9:16 (Story/Reel)', ratio: 9 / 16 },
  { id: '16-9', name: '16:9 (YouTube/HD)', ratio: 16 / 9 },
  { id: '4-5', name: '4:5 (Portrait)', ratio: 4 / 5 },
  { id: '3-2', name: '3:2 (Photo)', ratio: 3 / 2 },
];

export default function ImageCropPage() {
  const { lang } = useI18n();
  const [file, setFile] = useState<File | null>(null);
  const [imgSrc, setImgSrc] = useState<string | null>(null);
  const [naturalDimensions, setNaturalDimensions] = useState<{ width: number; height: number }>({ width: 0, height: 0 });

  // Transform states
  const [selectedPreset, setSelectedPreset] = useState<string>('free');
  const [rotation, setRotation] = useState<number>(0);
  const [flipH, setFlipH] = useState<boolean>(false);
  const [flipV, setFlipV] = useState<boolean>(false);
  const [format, setFormat] = useState<'image/png' | 'image/jpeg' | 'image/webp'>('image/png');
  const [quality, setQuality] = useState<number>(0.92);

  // Crop rect normalized to 0..1 relative to image
  const [cropNorm, setCropNorm] = useState<{ x: number; y: number; w: number; h: number }>({
    x: 0.1,
    y: 0.1,
    w: 0.8,
    h: 0.8,
  });

  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragType, setDragType] = useState<'move' | 'nw' | 'ne' | 'se' | 'sw' | null>(null);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [initialCrop, setInitialCrop] = useState<{ x: number; y: number; w: number; h: number }>({ x: 0, y: 0, w: 0, h: 0 });

  // Processing & Export
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const [outputFileName, setOutputFileName] = useState<string>('');

  const containerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    if (!file) {
      setImgSrc(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setImgSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const onImageLoaded = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    setNaturalDimensions({ width: img.naturalWidth, height: img.naturalHeight });
    setCropNorm({ x: 0.05, y: 0.05, w: 0.9, h: 0.9 });
  };

  const applyPresetRatio = useCallback((ratio: number | null) => {
    if (!ratio || naturalDimensions.width === 0 || naturalDimensions.height === 0) return;
    const imgAspect = naturalDimensions.width / naturalDimensions.height;

    let w = 0.8;
    let h = (w * imgAspect) / ratio;
    if (h > 0.9) {
      h = 0.8;
      w = (h * ratio) / imgAspect;
    }

    setCropNorm({
      x: Math.max(0, (1 - w) / 2),
      y: Math.max(0, (1 - h) / 2),
      w: Math.min(1, w),
      h: Math.min(1, h),
    });
  }, [naturalDimensions]);

  const handlePresetChange = (presetId: string) => {
    setSelectedPreset(presetId);
    const p = PRESETS.find((item) => item.id === presetId);
    if (p) {
      applyPresetRatio(p.ratio);
    }
  };

  // Drag handles for cropping
  const handlePointerDown = (type: 'move' | 'nw' | 'ne' | 'se' | 'sw', e: React.PointerEvent) => {
    e.preventDefault();
    setIsDragging(true);
    setDragType(type);
    setDragStart({ x: e.clientX, y: e.clientY });
    setInitialCrop({ ...cropNorm });
  };

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (!isDragging || !dragType || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const dx = (e.clientX - dragStart.x) / rect.width;
      const dy = (e.clientY - dragStart.y) / rect.height;

      setCropNorm((prev) => {
        let { x, y, w, h } = initialCrop;

        if (dragType === 'move') {
          x = Math.max(0, Math.min(1 - w, x + dx));
          y = Math.max(0, Math.min(1 - h, y + dy));
        } else if (dragType === 'se') {
          w = Math.max(0.05, Math.min(1 - x, w + dx));
          h = Math.max(0.05, Math.min(1 - y, h + dy));
        } else if (dragType === 'nw') {
          const newX = Math.max(0, Math.min(x + w - 0.05, x + dx));
          const newY = Math.max(0, Math.min(y + h - 0.05, y + dy));
          w = w + (x - newX);
          h = h + (y - newY);
          x = newX;
          y = newY;
        } else if (dragType === 'ne') {
          const newY = Math.max(0, Math.min(y + h - 0.05, y + dy));
          w = Math.max(0.05, Math.min(1 - x, w + dx));
          h = h + (y - newY);
          y = newY;
        } else if (dragType === 'sw') {
          const newX = Math.max(0, Math.min(x + w - 0.05, x + dx));
          w = w + (x - newX);
          h = Math.max(0.05, Math.min(1 - y, h + dy));
          x = newX;
        }

        return { x, y, w, h };
      });
    };

    const handlePointerUp = () => {
      setIsDragging(false);
      setDragType(null);
    };

    if (isDragging) {
      window.addEventListener('pointermove', handlePointerMove);
      window.addEventListener('pointerup', handlePointerUp);
    }
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [isDragging, dragType, dragStart, initialCrop]);

  const handleApplyCrop = async () => {
    if (!imgRef.current || naturalDimensions.width === 0) return;
    setIsProcessing(true);
    setProgress(30);

    try {
      const cropArea: CropArea = {
        x: Math.round(cropNorm.x * naturalDimensions.width),
        y: Math.round(cropNorm.y * naturalDimensions.height),
        width: Math.round(cropNorm.w * naturalDimensions.width),
        height: Math.round(cropNorm.h * naturalDimensions.height),
      };

      setProgress(60);
      const res = await transformImage(imgRef.current, {
        crop: cropArea,
        rotation,
        flipHorizontal: flipH,
        flipVertical: flipV,
        format,
        quality,
      });

      setProgress(100);
      setResultBlob(res.blob);
      const base = file?.name.replace(/\.[^/.]+$/, '') || 'cropped_image';
      const ext = format === 'image/png' ? 'png' : format === 'image/webp' ? 'webp' : 'jpg';
      setOutputFileName(`${base}_cropped.${ext}`);
    } catch (err) {
      console.error(err);
      alert(lang === 'es' ? 'Error al recortar la imagen' : 'Failed to crop image');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setResultBlob(null);
    setOutputFileName('');
    setRotation(0);
    setFlipH(false);
    setFlipV(false);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title={lang === 'es' ? 'Recortar y Redimensionar Imagen' : 'Crop & Resize Image'}
        description={
          lang === 'es'
            ? 'Recorta imágenes con presets para redes sociales (Instagram 1:1, Stories 9:16, YouTube 16:9), rota y ajusta dimensiones en tu navegador.'
            : 'Crop images with social media aspect ratios (Instagram 1:1, Stories 9:16, YouTube 16:9), rotate and scale in your browser.'
        }
        category="converters"
        categoryName={lang === 'es' ? 'Conversores' : 'Converters'}
        currentToolId="image-crop"
      />

      <ProcessingOverlay
        isProcessing={isProcessing}
        progress={progress}
        statusText={lang === 'es' ? 'Recortando imagen...' : 'Cropping image...'}
      />

      {!file && (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            acceptedFormats={['image/jpeg', 'image/png', 'image/webp', '.jpg', '.jpeg', '.png', '.webp', '.bmp']}
            onFileSelect={(f) => setFile(Array.isArray(f) ? f[0] : f)}
            title={lang === 'es' ? 'Selecciona o arrastra una imagen para recortar' : 'Select or drop an image to crop'}
          />
        </div>
      )}

      {file && imgSrc && !resultBlob && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start animate-in fade-in duration-200">
          {/* Main Visual Crop Canvas */}
          <div className="lg:col-span-8 flex flex-col items-center">
            <div
              ref={containerRef}
              className="relative select-none border border-zinc-700/80 rounded-2xl overflow-hidden bg-zinc-950 shadow-2xl max-w-full max-h-[65vh] flex items-center justify-center p-2"
            >
              {/* Image element */}
              <div className="relative inline-block max-w-full max-h-full">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  ref={imgRef}
                  src={imgSrc}
                  alt="Source"
                  onLoad={onImageLoaded}
                  className="max-h-[60vh] max-w-full object-contain pointer-events-none rounded-lg"
                  style={{
                    transform: `rotate(${rotation}deg) scaleX(${flipH ? -1 : 1}) scaleY(${flipV ? -1 : 1})`,
                    transition: 'transform 0.15s ease-out',
                  }}
                />

                {/* Darkened overlay outside crop */}
                <div
                  className="absolute inset-0 bg-black/60 pointer-events-none"
                  style={{
                    clipPath: `polygon(
                      0% 0%, 100% 0%, 100% 100%, 0% 100%,
                      0% 0%,
                      ${cropNorm.x * 100}% ${cropNorm.y * 100}%,
                      ${cropNorm.x * 100}% ${(cropNorm.y + cropNorm.h) * 100}%,
                      ${(cropNorm.x + cropNorm.w) * 100}% ${(cropNorm.y + cropNorm.h) * 100}%,
                      ${(cropNorm.x + cropNorm.w) * 100}% ${cropNorm.y * 100}%,
                      ${cropNorm.x * 100}% ${cropNorm.y * 100}%
                    )`,
                  }}
                />

                {/* Crop Box Bounding Rect */}
                <div
                  className="absolute border-2 border-indigo-400 bg-transparent shadow-2xl cursor-move touch-none"
                  style={{
                    left: `${cropNorm.x * 100}%`,
                    top: `${cropNorm.y * 100}%`,
                    width: `${cropNorm.w * 100}%`,
                    height: `${cropNorm.h * 100}%`,
                  }}
                  onPointerDown={(e) => handlePointerDown('move', e)}
                >
                  {/* Grid Lines inside crop */}
                  <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 pointer-events-none opacity-40">
                    <div className="border-r border-b border-white/60" />
                    <div className="border-r border-b border-white/60" />
                    <div className="border-b border-white/60" />
                    <div className="border-r border-b border-white/60" />
                    <div className="border-r border-b border-white/60" />
                    <div className="border-b border-white/60" />
                    <div className="border-r border-white/60" />
                    <div className="border-r border-white/60" />
                    <div />
                  </div>

                  {/* Corner Handles */}
                  <div
                    className="absolute -top-1.5 -left-1.5 w-4 h-4 bg-white border-2 border-indigo-600 rounded-sm cursor-nw-resize"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      handlePointerDown('nw', e);
                    }}
                  />
                  <div
                    className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-white border-2 border-indigo-600 rounded-sm cursor-ne-resize"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      handlePointerDown('ne', e);
                    }}
                  />
                  <div
                    className="absolute -bottom-1.5 -left-1.5 w-4 h-4 bg-white border-2 border-indigo-600 rounded-sm cursor-sw-resize"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      handlePointerDown('sw', e);
                    }}
                  />
                  <div
                    className="absolute -bottom-1.5 -right-1.5 w-4 h-4 bg-white border-2 border-indigo-600 rounded-sm cursor-se-resize"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      handlePointerDown('se', e);
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Quick Dimension indicator */}
            <div className="mt-3 flex items-center gap-4 text-xs text-zinc-400 font-mono">
              <span>
                {lang === 'es' ? 'Original: ' : 'Original: '}
                {naturalDimensions.width} × {naturalDimensions.height} px
              </span>
              <span>•</span>
              <span className="text-indigo-400 font-semibold">
                {lang === 'es' ? 'Recorte: ' : 'Crop: '}
                {Math.round(cropNorm.w * naturalDimensions.width)} × {Math.round(cropNorm.h * naturalDimensions.height)} px
              </span>
            </div>
          </div>

          {/* Controls Sidebar */}
          <div className="lg:col-span-4 space-y-6 bg-zinc-900/70 border border-zinc-800 p-5 rounded-2xl backdrop-blur-xl">
            {/* Aspect Ratio Presets */}
            <div>
              <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2.5 block">
                {lang === 'es' ? 'Proporción de Aspecto' : 'Aspect Ratio'}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {PRESETS.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => handlePresetChange(p.id)}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer text-left ${
                      selectedPreset === p.id
                        ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                        : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-750'
                    }`}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Rotation & Flip Controls */}
            <div>
              <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2.5 block">
                {lang === 'es' ? 'Orientación' : 'Orientation'}
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={() => setRotation((prev) => (prev + 90) % 360)}
                  className="flex flex-col items-center justify-center p-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-750 text-zinc-200 text-xs font-medium transition cursor-pointer"
                  title="Rotate 90°"
                >
                  <RotateCw className="w-4 h-4 mb-1 text-purple-400" />
                  <span>+90°</span>
                </button>
                <button
                  onClick={() => setFlipH(!flipH)}
                  className={`flex flex-col items-center justify-center p-2.5 rounded-xl text-xs font-medium transition cursor-pointer ${
                    flipH ? 'bg-indigo-600 text-white' : 'bg-zinc-800 hover:bg-zinc-750 text-zinc-200'
                  }`}
                  title="Flip Horizontal"
                >
                  <FlipHorizontal className="w-4 h-4 mb-1" />
                  <span>{lang === 'es' ? 'Espejo' : 'Mirror'}</span>
                </button>
                <button
                  onClick={() => setFlipV(!flipV)}
                  className={`flex flex-col items-center justify-center p-2.5 rounded-xl text-xs font-medium transition cursor-pointer ${
                    flipV ? 'bg-indigo-600 text-white' : 'bg-zinc-800 hover:bg-zinc-750 text-zinc-200'
                  }`}
                  title="Flip Vertical"
                >
                  <FlipVertical className="w-4 h-4 mb-1" />
                  <span>{lang === 'es' ? 'Invertir' : 'Invert'}</span>
                </button>
              </div>
            </div>

            {/* Export format & Quality */}
            <div>
              <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2 block">
                {lang === 'es' ? 'Formato de Salida' : 'Output Format'}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['image/png', 'image/jpeg', 'image/webp'] as const).map((fmt) => (
                  <button
                    key={fmt}
                    onClick={() => setFormat(fmt)}
                    className={`py-2 text-xs font-semibold rounded-xl uppercase transition cursor-pointer ${
                      format === fmt
                        ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                        : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-750'
                    }`}
                  >
                    {fmt.replace('image/', '')}
                  </button>
                ))}
              </div>
            </div>

            {format !== 'image/png' && (
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-zinc-400">{lang === 'es' ? 'Calidad' : 'Quality'}</span>
                  <span className="text-white font-mono font-bold">{Math.round(quality * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0.2"
                  max="1.0"
                  step="0.05"
                  value={quality}
                  onChange={(e) => setQuality(parseFloat(e.target.value))}
                  className="w-full accent-indigo-500 cursor-pointer"
                />
              </div>
            )}

            {/* Submit Action */}
            <button
              onClick={handleApplyCrop}
              className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold text-sm shadow-xl shadow-indigo-600/25 flex items-center justify-center gap-2 cursor-pointer transition-all hover:scale-[1.01]"
            >
              <CropIcon className="w-4 h-4" />
              <span>{lang === 'es' ? 'Recortar y Guardar' : 'Crop & Save Image'}</span>
            </button>
          </div>
        </div>
      )}

      {resultBlob && (
        <ExportPanel
          resultBlob={resultBlob}
          fileName={outputFileName}
          fileType="image"
          onReset={handleReset}
          suggestedTools={['photo-filters', 'image-compressor', 'converters']}
        />
      )}
    </div>
  );
}
