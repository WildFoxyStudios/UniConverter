'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Sliders, Sparkles, RefreshCw, Download, Image as ImageIcon } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { useI18n } from '@/lib/i18n/context';

interface FilterValues {
  brightness: number; // 100% default
  contrast: number; // 100% default
  saturate: number; // 100% default
  grayscale: number; // 0% default
  sepia: number; // 0% default
  blur: number; // 0px default
  hueRotate: number; // 0deg default
  invert: number; // 0% default
}

const DEFAULT_FILTERS: FilterValues = {
  brightness: 100,
  contrast: 100,
  saturate: 100,
  grayscale: 0,
  sepia: 0,
  blur: 0,
  hueRotate: 0,
  invert: 0,
};

interface Preset {
  name: string;
  nameEs: string;
  filters: FilterValues;
}

const PRESETS: Preset[] = [
  { name: 'Original', nameEs: 'Original', filters: DEFAULT_FILTERS },
  {
    name: 'Vintage',
    nameEs: 'Vintage',
    filters: { ...DEFAULT_FILTERS, sepia: 40, contrast: 110, saturate: 85, brightness: 105 },
  },
  {
    name: 'Noir',
    nameEs: 'Noir',
    filters: { ...DEFAULT_FILTERS, grayscale: 100, contrast: 140, brightness: 95 },
  },
  {
    name: 'Vibrant',
    nameEs: 'Vibrante',
    filters: { ...DEFAULT_FILTERS, saturate: 160, contrast: 115, brightness: 105 },
  },
  {
    name: 'Cinematic',
    nameEs: 'Cinematográfico',
    filters: { ...DEFAULT_FILTERS, contrast: 125, saturate: 90, brightness: 95, sepia: 15 },
  },
  {
    name: 'Warm Summer',
    nameEs: 'Cálido',
    filters: { ...DEFAULT_FILTERS, sepia: 25, saturate: 130, brightness: 108 },
  },
  {
    name: 'Cyberpunk',
    nameEs: 'Cyberpunk',
    filters: { ...DEFAULT_FILTERS, hueRotate: 180, contrast: 135, saturate: 170 },
  },
];

export default function PhotoFiltersPage() {
  const { lang } = useI18n();
  const [file, setFile] = useState<File | null>(null);
  const [imgSrc, setImgSrc] = useState<string | null>(null);
  const [filters, setFilters] = useState<FilterValues>(DEFAULT_FILTERS);

  // Export states
  const [format, setFormat] = useState<'image/png' | 'image/jpeg' | 'image/webp'>('image/png');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const [outputFileName, setOutputFileName] = useState<string>('');

  const imgRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!file) {
      setImgSrc(null);
      setResultBlob(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setImgSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const cssFilterString = `brightness(${filters.brightness}%) contrast(${filters.contrast}%) saturate(${filters.saturate}%) grayscale(${filters.grayscale}%) sepia(${filters.sepia}%) blur(${filters.blur}px) hue-rotate(${filters.hueRotate}deg) invert(${filters.invert}%)`;

  const handleExport = async () => {
    if (!imgRef.current) return;
    setIsProcessing(true);

    try {
      const img = imgRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Could not create canvas context');

      ctx.filter = cssFilterString;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      canvas.toBlob(
        (blob) => {
          if (blob) {
            setResultBlob(blob);
            const base = file?.name.replace(/\.[^/.]+$/, '') || 'filtered_photo';
            const ext = format === 'image/png' ? 'png' : format === 'image/webp' ? 'webp' : 'jpg';
            setOutputFileName(`${base}_styled.${ext}`);
          }
          setIsProcessing(false);
        },
        format,
        0.95
      );
    } catch (err) {
      console.error(err);
      setIsProcessing(false);
    }
  };

  const updateFilter = (key: keyof FilterValues, val: number) => {
    setFilters((prev) => ({ ...prev, [key]: val }));
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title={lang === 'es' ? 'Filtros y Ajustes de Imagen' : 'Photo Filters & Adjustments'}
        description={
          lang === 'es'
            ? 'Aplica filtros estéticos, brillo, contraste, saturación, escala de grises y desenfoque a tus imágenes en tiempo real.'
            : 'Apply cinematic filters, brightness, contrast, saturation, and artistic adjustments in real time.'
        }
        category="converters"
        categoryName={lang === 'es' ? 'Conversores' : 'Converters'}
        currentToolId="photo-filters"
      />

      <ProcessingOverlay isProcessing={isProcessing} progress={70} />

      {!file && (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            acceptedFormats={['image/jpeg', 'image/png', 'image/webp', '.jpg', '.jpeg', '.png', '.webp', '.bmp']}
            onFileSelect={(f) => setFile(Array.isArray(f) ? f[0] : f)}
            title={lang === 'es' ? 'Selecciona o arrastra una foto para aplicar filtros' : 'Select or drop a photo to apply filters'}
          />
        </div>
      )}

      {file && imgSrc && !resultBlob && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start animate-in fade-in duration-200">
          {/* Visual Live Preview */}
          <div className="lg:col-span-8 flex flex-col items-center">
            <div className="relative border border-zinc-700/80 rounded-3xl overflow-hidden bg-zinc-950 shadow-2xl p-2 max-w-full flex items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                ref={imgRef}
                src={imgSrc}
                alt="Filter Preview"
                className="max-h-[60vh] max-w-full object-contain rounded-2xl transition-all duration-75"
                style={{ filter: cssFilterString }}
              />
            </div>

            {/* Presets Bar */}
            <div className="mt-5 w-full flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin">
              {PRESETS.map((p, i) => (
                <button
                  key={i}
                  onClick={() => setFilters(p.filters)}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap bg-zinc-850 hover:bg-zinc-800 text-zinc-200 hover:text-white border border-zinc-700 transition cursor-pointer"
                >
                  {lang === 'es' ? p.nameEs : p.name}
                </button>
              ))}
            </div>
          </div>

          {/* Controls Sidebar */}
          <div className="lg:col-span-4 space-y-4 bg-zinc-900/60 border border-zinc-800 p-5 rounded-3xl backdrop-blur-xl">
            <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
              <span className="text-xs font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-indigo-400" />
                <span>{lang === 'es' ? 'Ajustes Manuales' : 'Manual Adjustments'}</span>
              </span>
              <button
                onClick={() => setFilters(DEFAULT_FILTERS)}
                className="flex items-center gap-1 text-[11px] text-zinc-400 hover:text-white transition cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                <span>{lang === 'es' ? 'Restablecer' : 'Reset'}</span>
              </button>
            </div>

            {/* Sliders */}
            <div className="space-y-3 max-h-[45vh] overflow-y-auto pr-1">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-zinc-400">{lang === 'es' ? 'Brillo' : 'Brightness'}</span>
                  <span className="text-white font-mono">{filters.brightness}%</span>
                </div>
                <input
                  type="range"
                  min="30"
                  max="200"
                  value={filters.brightness}
                  onChange={(e) => updateFilter('brightness', Number(e.target.value))}
                  className="w-full accent-indigo-500 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-zinc-400">{lang === 'es' ? 'Contraste' : 'Contrast'}</span>
                  <span className="text-white font-mono">{filters.contrast}%</span>
                </div>
                <input
                  type="range"
                  min="30"
                  max="200"
                  value={filters.contrast}
                  onChange={(e) => updateFilter('contrast', Number(e.target.value))}
                  className="w-full accent-indigo-500 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-zinc-400">{lang === 'es' ? 'Saturación' : 'Saturation'}</span>
                  <span className="text-white font-mono">{filters.saturate}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="250"
                  value={filters.saturate}
                  onChange={(e) => updateFilter('saturate', Number(e.target.value))}
                  className="w-full accent-indigo-500 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-zinc-400">{lang === 'es' ? 'Escala de Grises' : 'Grayscale'}</span>
                  <span className="text-white font-mono">{filters.grayscale}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={filters.grayscale}
                  onChange={(e) => updateFilter('grayscale', Number(e.target.value))}
                  className="w-full accent-indigo-500 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-zinc-400">Sepia</span>
                  <span className="text-white font-mono">{filters.sepia}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={filters.sepia}
                  onChange={(e) => updateFilter('sepia', Number(e.target.value))}
                  className="w-full accent-indigo-500 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-zinc-400">{lang === 'es' ? 'Desenfoque (Blur)' : 'Blur'}</span>
                  <span className="text-white font-mono">{filters.blur}px</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="15"
                  step="0.5"
                  value={filters.blur}
                  onChange={(e) => updateFilter('blur', Number(e.target.value))}
                  className="w-full accent-indigo-500 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-zinc-400">{lang === 'es' ? 'Tono (Hue Rotate)' : 'Hue Rotate'}</span>
                  <span className="text-white font-mono">{filters.hueRotate}°</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="360"
                  value={filters.hueRotate}
                  onChange={(e) => updateFilter('hueRotate', Number(e.target.value))}
                  className="w-full accent-indigo-500 cursor-pointer"
                />
              </div>
            </div>

            {/* Format Picker */}
            <div className="pt-2">
              <label className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider mb-1.5 block">
                {lang === 'es' ? 'Formato de Descarga' : 'Export Format'}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['image/png', 'image/jpeg', 'image/webp'] as const).map((fmt) => (
                  <button
                    key={fmt}
                    onClick={() => setFormat(fmt)}
                    className={`py-1.5 text-xs font-bold rounded-xl uppercase transition cursor-pointer ${
                      format === fmt ? 'bg-indigo-600 text-white' : 'bg-zinc-800 text-zinc-400'
                    }`}
                  >
                    {fmt.replace('image/', '')}
                  </button>
                ))}
              </div>
            </div>

            {/* Export button */}
            <button
              onClick={handleExport}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold text-xs shadow-lg shadow-indigo-600/25 flex items-center justify-center gap-2 cursor-pointer transition hover:scale-[1.01]"
            >
              <Sparkles className="w-4 h-4" />
              <span>{lang === 'es' ? 'Guardar Imagen Editada' : 'Save Styled Image'}</span>
            </button>
          </div>
        </div>
      )}

      {resultBlob && (
        <ExportPanel
          resultBlob={resultBlob}
          fileName={outputFileName}
          fileType="image"
          onReset={() => {
            setFile(null);
            setResultBlob(null);
            setFilters(DEFAULT_FILTERS);
          }}
          suggestedTools={['image-crop', 'image-compressor', 'converters']}
        />
      )}
    </div>
  );
}
