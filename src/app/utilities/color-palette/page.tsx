'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Palette,
  Pipette,
  Copy,
  Check,
  Download,
  FileCode,
  FileText,
  Sparkles,
  Layers,
} from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import {
  extractPaletteFromImage,
  ExtractedColor,
  exportPaletteToCss,
  exportPaletteToJson,
  rgbToHex,
  rgbToHsl,
  getContrastTextColor,
} from '@/lib/image/color-engine';
import { useI18n } from '@/lib/i18n/context';
import { notify } from '@/lib/ui/notify';

export default function ColorPalettePage() {
  const { lang } = useI18n();
  const [file, setFile] = useState<File | null>(null);
  const [imgSrc, setImgSrc] = useState<string | null>(null);
  const [palette, setPalette] = useState<ExtractedColor[]>([]);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [colorCount, setColorCount] = useState<number>(8);
  const [eyedropperColor, setEyedropperColor] = useState<ExtractedColor | null>(null);

  const imgRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!file) {
      setImgSrc(null);
      setPalette([]);
      setEyedropperColor(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setImgSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const onImageLoaded = async () => {
    if (!imgRef.current) return;
    const colors = await extractPaletteFromImage(imgRef.current, colorCount);
    setPalette(colors);
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedHex(id);
    setTimeout(() => setCopiedHex(null), 1800);
  };

  // Eyedropper API or canvas sampler
  const handlePickSpotColor = async () => {
    // If native EyeDropper API is supported in modern Chromium/Edge
     
    if (typeof window !== 'undefined' && 'EyeDropper' in window) {
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const eyeDropper = new (window as any).EyeDropper();
        const result = await eyeDropper.open();
        const hex = result.sRGBHex.toUpperCase();
        const r = parseInt(hex.slice(1, 3), 16);
        const g = parseInt(hex.slice(3, 5), 16);
        const b = parseInt(hex.slice(5, 7), 16);
        setEyedropperColor({
          hex,
          rgb: { r, g, b },
          hsl: rgbToHsl(r, g, b),
          percentage: 0,
          textColor: getContrastTextColor(r, g, b),
        });
      } catch {
        // User cancelled eyedropper
      }
    } else {
      notify.warn(lang === 'es' ? 'Haz clic directamente sobre la imagen para seleccionar un color puntual.' : 'Click directly on the image to sample a spot color.');
    }
  };

  const handleImageCanvasClick = (e: React.MouseEvent<HTMLImageElement>) => {
    if (!imgRef.current) return;
    const rect = imgRef.current.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * imgRef.current.naturalWidth);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * imgRef.current.naturalHeight);

    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(imgRef.current, x, y, 1, 1, 0, 0, 1, 1);
    const pixel = ctx.getImageData(0, 0, 1, 1).data;
    const r = pixel[0], g = pixel[1], b = pixel[2];
    const hex = rgbToHex(r, g, b);
    setEyedropperColor({
      hex,
      rgb: { r, g, b },
      hsl: rgbToHsl(r, g, b),
      percentage: 0,
      textColor: getContrastTextColor(r, g, b),
    });
  };

  const downloadCss = () => {
    const css = exportPaletteToCss(palette);
    const blob = new Blob([css], { type: 'text/css' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'palette.css';
    a.click();
  };

  const downloadJson = () => {
    const json = exportPaletteToJson(palette);
    const blob = new Blob([json], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'palette.json';
    a.click();
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title={lang === 'es' ? 'Extractor de Paletas de Color' : 'Color Palette Extractor'}
        description={
          lang === 'es'
            ? 'Extrae automáticamente los colores dominantes de cualquier imagen en códigos HEX, RGB y HSL con exportación a CSS y JSON.'
            : 'Extract dominant color palettes from any photo or image with HEX, RGB, and HSL codes, exportable to CSS and JSON.'
        }
        category="utilities"
        categoryName={lang === 'es' ? 'Utilidades' : 'Utilities'}
        currentToolId="color-palette"
      />

      {!file && (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            acceptedFormats={['image/jpeg', 'image/png', 'image/webp', '.jpg', '.jpeg', '.png', '.webp', '.bmp']}
            onFileSelect={(f) => setFile(Array.isArray(f) ? f[0] : f)}
            title={lang === 'es' ? 'Selecciona o arrastra una imagen para extraer colores' : 'Select or drop an image to extract colors'}
          />
        </div>
      )}

      {file && imgSrc && (
        <div className="space-y-8 animate-in fade-in duration-200">
          {/* Top Preview and Controls */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Image Preview & Click Sampler */}
            <div className="lg:col-span-6 flex flex-col items-center">
              <div className="relative border border-zinc-700/80 rounded-3xl overflow-hidden bg-zinc-950 shadow-2xl p-2 max-w-full">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  ref={imgRef}
                  src={imgSrc}
                  alt="Palette Source"
                  onLoad={onImageLoaded}
                  onClick={handleImageCanvasClick}
                  className="max-h-[50vh] max-w-full object-contain rounded-2xl cursor-crosshair hover:opacity-95 transition"
                  title={lang === 'es' ? 'Haz clic en cualquier punto para muestrear color' : 'Click anywhere on image to pick a color'}
                />
              </div>

              <div className="mt-4 flex items-center gap-3">
                <button
                  onClick={handlePickSpotColor}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-850 hover:bg-zinc-800 text-white text-xs font-semibold border border-zinc-700 transition cursor-pointer"
                >
                  <Pipette className="w-4 h-4 text-indigo-400" />
                  <span>{lang === 'es' ? 'Cuentagotas' : 'Eyedropper'}</span>
                </button>

                <button
                  onClick={() => setFile(null)}
                  className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-850 text-zinc-400 hover:text-white text-xs font-semibold border border-zinc-800 transition cursor-pointer"
                >
                  {lang === 'es' ? 'Cambiar Imagen' : 'Change Image'}
                </button>
              </div>

              {/* Spot Color Card if clicked */}
              {eyedropperColor && (
                <div className="mt-4 w-full p-4 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-between shadow-xl">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-xl shadow-md border border-white/20"
                      style={{ backgroundColor: eyedropperColor.hex }}
                    />
                    <div>
                      <div className="text-xs font-bold text-white font-mono">{eyedropperColor.hex}</div>
                      <div className="text-[10px] text-zinc-400 font-mono">
                        rgb({eyedropperColor.rgb.r}, {eyedropperColor.rgb.g}, {eyedropperColor.rgb.b})
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => handleCopy(eyedropperColor.hex, 'eyedropper')}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-750 text-xs font-medium text-white transition cursor-pointer"
                  >
                    {copiedHex === 'eyedropper' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedHex === 'eyedropper' ? '¡Copiado!' : 'Copiar'}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Extracted Swatches Grid */}
            <div className="lg:col-span-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <Palette className="w-4 h-4 text-indigo-400" />
                  <span>{lang === 'es' ? 'Paleta Dominante' : 'Dominant Palette'}</span>
                </h3>

                <div className="flex items-center gap-2">
                  <button
                    onClick={downloadCss}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-zinc-850 hover:bg-zinc-800 text-xs font-semibold text-zinc-300 border border-zinc-700 transition cursor-pointer"
                    title="Export CSS Variables"
                  >
                    <FileCode className="w-3.5 h-3.5 text-blue-400" />
                    <span>CSS</span>
                  </button>
                  <button
                    onClick={downloadJson}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-zinc-850 hover:bg-zinc-800 text-xs font-semibold text-zinc-300 border border-zinc-700 transition cursor-pointer"
                    title="Export JSON"
                  >
                    <FileText className="w-3.5 h-3.5 text-amber-400" />
                    <span>JSON</span>
                  </button>
                </div>
              </div>

              {/* Connected Color Bar */}
              <div className="h-10 w-full rounded-2xl overflow-hidden flex shadow-2xl border border-zinc-800">
                {palette.map((c, i) => (
                  <div
                    key={i}
                    style={{ backgroundColor: c.hex, width: `${Math.max(10, c.percentage)}%` }}
                    className="h-full transition-all hover:opacity-90 relative group cursor-pointer"
                    onClick={() => handleCopy(c.hex, c.hex)}
                    title={`Click to copy: ${c.hex}`}
                  />
                ))}
              </div>

              {/* Cards List */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {palette.map((c, index) => (
                  <div
                    key={index}
                    className="p-3.5 rounded-2xl bg-zinc-900/80 border border-zinc-800 hover:border-zinc-700 transition-all flex items-center justify-between shadow-lg"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="w-11 h-11 rounded-xl shadow-md border border-white/10 shrink-0"
                        style={{ backgroundColor: c.hex }}
                      />
                      <div>
                        <div className="text-xs font-extrabold text-white font-mono tracking-wider">{c.hex}</div>
                        <div className="text-[10px] text-zinc-400 font-mono">
                          rgb({c.rgb.r}, {c.rgb.g}, {c.rgb.b})
                        </div>
                        <div className="text-[10px] text-indigo-400 font-mono">
                          hsl({c.hsl.h}°, {c.hsl.s}%, {c.hsl.l}%)
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => handleCopy(c.hex, c.hex)}
                      className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-750 text-zinc-300 hover:text-white transition cursor-pointer shrink-0"
                      title={lang === 'es' ? 'Copiar código HEX' : 'Copy HEX code'}
                    >
                      {copiedHex === c.hex ? (
                        <Check className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
