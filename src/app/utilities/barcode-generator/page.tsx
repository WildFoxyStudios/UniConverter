'use client';

import React, { useState, useMemo } from 'react';
import {
  Barcode,
  Download,
  Copy,
  Check,
  Sparkles,
  Sliders,
  Palette,
  FileCode,
} from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import {
  generateBarcodeSvg,
  barcodeSvgToPng,
  BarcodeFormat,
  BarcodeOptions,
} from '@/lib/utilities/barcode-engine';
import { useI18n } from '@/lib/i18n/context';
import { notify } from '@/lib/ui/notify';

export default function BarcodeGeneratorPage() {
  const { lang } = useI18n();

  const [format, setFormat] = useState<BarcodeFormat>('CODE128');
  const [text, setText] = useState<string>('UniConverter-2026');
  const [barWidth, setBarWidth] = useState<number>(2);
  const [barHeight, setBarHeight] = useState<number>(100);
  const [lineColor, setLineColor] = useState<string>('#000000');
  const [background, setBackground] = useState<string>('#ffffff');
  const [displayValue, setDisplayValue] = useState<boolean>(true);

  const [copiedSvg, setCopiedSvg] = useState<boolean>(false);
  const [isExportingPng, setIsExportingPng] = useState<boolean>(false);

  // Generate SVG string
  const svgString = useMemo(() => {
    try {
      const opts: BarcodeOptions = {
        format,
        text: text.trim() || '123456',
        width: barWidth,
        height: barHeight,
        lineColor,
        background,
        displayValue,
      };
      return generateBarcodeSvg(opts);
    } catch {
      return '';
    }
  }, [format, text, barWidth, barHeight, lineColor, background, displayValue]);

  const handleDownloadSvg = () => {
    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `barcode_${format.toLowerCase()}_${Date.now()}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadPng = async () => {
    setIsExportingPng(true);
    try {
      const pngBlob = await barcodeSvgToPng(svgString);
      const url = URL.createObjectURL(pngBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `barcode_${format.toLowerCase()}_${Date.now()}.png`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err: unknown) {
      notify.error(err);
    } finally {
      setIsExportingPng(false);
    }
  };

  const handleCopySvg = () => {
    navigator.clipboard.writeText(svgString);
    setCopiedSvg(true);
    setTimeout(() => setCopiedSvg(false), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title={lang === 'es' ? 'Generador de Códigos de Barras' : 'Barcode Generator Studio'}
        description={
          lang === 'es'
            ? 'Crea códigos de barras estándar (Code 128, EAN-13, UPC-A, Code 39) en SVG vectorial o PNG de alta resolución con colores personalizados.'
            : 'Create standard retail & commercial 1D barcodes (Code 128, EAN-13, UPC-A, Code 39) in infinite SVG vector or high-res PNG.'
        }
        category="utilities"
        categoryName={lang === 'es' ? 'Utilidades' : 'Utilities'}
        currentToolId="barcode-generator"
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Controls Column */}
        <div className="glass-panel rounded-2xl sm:rounded-3xl p-6 border border-zinc-800 shadow-2xl space-y-5 md:col-span-1">
          <div>
            <label className="text-xs font-semibold text-zinc-400 block mb-2">
              {lang === 'es' ? 'Formato del Código' : 'Barcode Format'}
            </label>
            <select
              value={format}
              onChange={(e) => {
                const nextFmt = e.target.value as BarcodeFormat;
                setFormat(nextFmt);
                if (nextFmt === 'EAN13' && !/^\d{12,13}$/.test(text)) {
                  setText('590123412345');
                } else if (nextFmt === 'UPCA' && !/^\d{11,12}$/.test(text)) {
                  setText('01234567890');
                }
              }}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white font-bold"
            >
              <option value="CODE128">Code 128 (Universal)</option>
              <option value="EAN13">{lang === 'es' ? 'EAN-13 (Comercial, 13 dígitos)' : 'EAN-13 (Retail, 13 digits)'}</option>
              <option value="UPCA">{lang === 'es' ? 'UPC-A (Comercial, 12 dígitos)' : 'UPC-A (Retail, 12 digits)'}</option>
              <option value="CODE39">Code 39 (Industrial)</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-zinc-400 block mb-2">
              {lang === 'es' ? 'Valor / Texto a Codificar' : 'Value / Text to Encode'}
            </label>
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="e.g. 123456789"
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2 text-xs text-white font-mono focus:border-blue-500 focus:outline-none"
            />
            <span className="text-[10px] text-zinc-500 block mt-1">
              {format === 'EAN13'
                ? (lang === 'es' ? 'Requiere 12 dígitos (el 13 es de control)' : 'Requires 12 digits (13th is checksum)')
                : format === 'UPCA'
                ? (lang === 'es' ? 'Requiere 11 dígitos' : 'Requires 11 digits')
                : (lang === 'es' ? 'Admite letras, números y símbolos' : 'Supports alphanumeric and symbols')}
            </span>
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="text-xs font-semibold text-zinc-400">
                {lang === 'es' ? 'Altura de Barras' : 'Bar Height'}
              </label>
              <span className="font-mono text-xs text-blue-400">{barHeight}px</span>
            </div>
            <input
              type="range"
              min="40"
              max="180"
              value={barHeight}
              onChange={(e) => setBarHeight(Number(e.target.value))}
              className="w-full accent-blue-500"
            />
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="text-xs font-semibold text-zinc-400">
                {lang === 'es' ? 'Grosor de Barras' : 'Bar Width'}
              </label>
              <span className="font-mono text-xs text-blue-400">{barWidth}px</span>
            </div>
            <input
              type="range"
              min="1"
              max="4"
              value={barWidth}
              onChange={(e) => setBarWidth(Number(e.target.value))}
              className="w-full accent-blue-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div>
              <label className="text-[11px] font-semibold text-zinc-400 block mb-1">
                {lang === 'es' ? 'Color Barras' : 'Bar Color'}
              </label>
              <div className="flex items-center gap-2 bg-zinc-950 p-1.5 rounded-xl border border-zinc-800">
                <input
                  type="color"
                  value={lineColor}
                  onChange={(e) => setLineColor(e.target.value)}
                  className="w-6 h-6 rounded cursor-pointer bg-transparent border-0"
                />
                <span className="font-mono text-[10px] text-zinc-300 uppercase">{lineColor}</span>
              </div>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-zinc-400 block mb-1">
                {lang === 'es' ? 'Color Fondo' : 'Background'}
              </label>
              <div className="flex items-center gap-2 bg-zinc-950 p-1.5 rounded-xl border border-zinc-800">
                <input
                  type="color"
                  value={background}
                  onChange={(e) => setBackground(e.target.value)}
                  className="w-6 h-6 rounded cursor-pointer bg-transparent border-0"
                />
                <span className="font-mono text-[10px] text-zinc-300 uppercase">{background}</span>
              </div>
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={displayValue}
              onChange={(e) => setDisplayValue(e.target.checked)}
              className="accent-blue-500 rounded"
            />
            {lang === 'es' ? 'Mostrar texto legible debajo' : 'Show readable text label'}
          </label>
        </div>

        {/* Live Preview & Export Column */}
        <div className="glass-panel rounded-2xl sm:rounded-3xl p-6 sm:p-8 border border-zinc-800 shadow-2xl flex flex-col justify-between md:col-span-2 space-y-6">
          <div className="flex-1 flex flex-col items-center justify-center p-6 bg-zinc-950/80 rounded-2xl border border-zinc-850 overflow-x-auto min-h-[220px]">
            {svgString ? (
              <div
                className="p-4 rounded-xl shadow-lg inline-block transition-transform hover:scale-[1.02]"
                dangerouslySetInnerHTML={{ __html: svgString }}
              />
            ) : (
              <span className="text-xs text-red-400">
                {lang === 'es' ? 'Entrada no válida para este formato' : 'Invalid input for this format'}
              </span>
            )}
          </div>

          {/* Export Action Buttons */}
          <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-zinc-850">
            <button
              onClick={handleCopySvg}
              className="px-4 py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 font-bold text-xs flex items-center gap-2 transition cursor-pointer touch-manipulation min-h-[44px]"
            >
              {copiedSvg ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              {copiedSvg ? (lang === 'es' ? 'SVG Copiado' : 'SVG Copied') : (lang === 'es' ? 'Copiar SVG' : 'Copy SVG')}
            </button>

            <button
              onClick={handleDownloadSvg}
              className="px-5 py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-blue-400 font-bold text-xs flex items-center gap-2 transition cursor-pointer touch-manipulation min-h-[44px]"
            >
              <FileCode className="w-4 h-4" />
              {lang === 'es' ? 'Descargar SVG' : 'Download SVG'}
            </button>

            <button
              onClick={handleDownloadPng}
              disabled={isExportingPng}
              className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-lg flex items-center gap-2 transition cursor-pointer touch-manipulation min-h-[44px]"
            >
              <Download className="w-4 h-4" />
              {isExportingPng ? (lang === 'es' ? 'Renderizando...' : 'Rendering...') : (lang === 'es' ? 'Descargar PNG' : 'Download PNG')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
