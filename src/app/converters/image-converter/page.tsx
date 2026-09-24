'use client';

import React, { useState } from 'react';
import { Repeat, Image as ImageIcon, Sliders, Layers, Sparkles, Download, Check, FileArchive } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { convertImage, ImageConvertOptions } from '@/lib/image/image-engine';
import { useI18n } from '@/lib/i18n/context';
import JSZip from 'jszip';

export default function ImageConverterPage() {
  const { lang } = useI18n();
  const [files, setFiles] = useState<File[]>([]);
  const [targetFormat, setTargetFormat] = useState<'webp' | 'png' | 'jpeg' | 'bmp' | 'ico' | 'avif'>('webp');
  const [quality, setQuality] = useState<number>(0.9);
  const [maxWidth, setMaxWidth] = useState<number | undefined>(undefined);
  const [bgColor, setBgColor] = useState<string>('#ffffff');

  // Processing state
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const [outputFileName, setOutputFileName] = useState<string>('');
  const [isZipOutput, setIsZipOutput] = useState<boolean>(false);

  const handleFilesSelect = (selectedFiles: File | File[]) => {
    const list = Array.isArray(selectedFiles) ? selectedFiles : [selectedFiles];
    setFiles(list);
  };

  const handleConvert = async () => {
    if (files.length === 0) return;
    setIsProcessing(true);
    setProgress(10);

    try {
      const options: ImageConvertOptions = {
        format: targetFormat,
        quality,
        maxWidth,
        backgroundColor: bgColor,
      };

      if (files.length === 1) {
        // Single image conversion
        setProgress(50);
        const res = await convertImage(files[0], files[0].name, options);
        setProgress(100);
        setResultBlob(res.blob);
        setOutputFileName(res.fileName);
        setIsZipOutput(false);
      } else {
        // Batch conversion packaged into ZIP
        const zip = new JSZip();
        for (let i = 0; i < files.length; i++) {
          const f = files[i];
          const res = await convertImage(f, f.name, options);
          zip.file(res.fileName, res.blob);
          setProgress(Math.round(((i + 1) / files.length) * 85) + 10);
        }
        const zipBlob = await zip.generateAsync({ type: 'blob' });
        setProgress(100);
        setResultBlob(zipBlob);
        setOutputFileName(`converted_images_${targetFormat}.zip`);
        setIsZipOutput(true);
      }
    } catch (err: unknown) {
      console.error(err);
      alert(lang === 'es' ? 'Error al convertir imágenes: ' + (err as Error).message : 'Error converting images: ' + (err as Error).message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    setFiles([]);
    setResultBlob(null);
    setOutputFileName('');
    setProgress(0);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title={lang === 'es' ? 'Convertidor de Imágenes' : 'Image Converter'}
        description={
          lang === 'es'
            ? 'Convierte imágenes individuales o por lotes entre formatos WebP, PNG, JPG, BMP e ICO (Favicon) en tu navegador.'
            : 'Convert individual or batch images between WebP, PNG, JPG, BMP, and ICO (Favicons) directly in your browser.'
        }
        category="converters"
        categoryName={lang === 'es' ? 'Conversores' : 'Converters'}
        currentToolId="image-converter"
      />

      <ProcessingOverlay
        isProcessing={isProcessing}
        progress={progress}
        statusText={
          lang === 'es'
            ? `Procesando y convirtiendo imágenes a ${targetFormat.toUpperCase()} (${progress}%)...`
            : `Processing and converting images to ${targetFormat.toUpperCase()} (${progress}%)...`
        }
      />

      {files.length === 0 && (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            onFileSelect={handleFilesSelect}
            acceptedFormats={['image/*', '.png', '.jpg', '.jpeg', '.webp', '.avif', '.bmp', '.svg', '.ico']}
            title={lang === 'es' ? 'Arrastra una o varias imágenes aquí' : 'Drop one or multiple images here'}
            subtitle={lang === 'es' ? 'Soporta conversión individual o por lotes (PNG, JPG, WebP, SVG, ICO)' : 'Supports single or batch conversion (PNG, JPG, WebP, SVG, ICO)'}
            icon="universal"
            multiple={true}
          />
        </div>
      )}

      {files.length > 0 && !resultBlob && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Files strip */}
          <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                <ImageIcon className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-white">
                  {files.length === 1 ? files[0].name : `${files.length} ${lang === 'es' ? 'imágenes seleccionadas' : 'images selected'}`}
                </h4>
                <p className="text-xs text-zinc-400">
                  {(files.reduce((acc, f) => acc + f.size, 0) / (1024 * 1024)).toFixed(2)} MB {lang === 'es' ? 'en total' : 'total'}
                </p>
              </div>
            </div>
            <button onClick={handleReset} className="text-xs text-zinc-400 hover:text-white px-3 py-1.5 rounded-lg hover:bg-zinc-800">
              {lang === 'es' ? 'Cambiar Selección' : 'Change Selection'}
            </button>
          </div>

          {/* Settings Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Target format */}
            <div className="p-5 rounded-2xl bg-zinc-900/80 border border-zinc-800 space-y-3">
              <label className="text-xs font-semibold text-zinc-300 block uppercase tracking-wider">
                {lang === 'es' ? '1. Formato de Salida' : '1. Target Format'}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'webp', label: 'WebP', desc: lang === 'es' ? 'Moderno y ligero' : 'Web Standard' },
                  { id: 'png', label: 'PNG', desc: lang === 'es' ? 'Sin pérdida' : 'Lossless' },
                  { id: 'jpeg', label: 'JPG', desc: lang === 'es' ? 'Fotográfico' : 'Universal' },
                  { id: 'ico', label: 'ICO', desc: lang === 'es' ? 'Favicon (16/32/48)' : 'Favicon' },
                  { id: 'bmp', label: 'BMP', desc: lang === 'es' ? 'Mapa de bits' : 'Bitmap' },
                  { id: 'avif', label: 'AVIF', desc: lang === 'es' ? 'Alta eficiencia' : 'Next-gen' },
                ].map((fmt) => (
                  <button
                    key={fmt.id}
                    onClick={() => setTargetFormat(fmt.id as typeof targetFormat)}
                    className={`p-3 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1 ${
                      targetFormat === fmt.id
                        ? 'bg-emerald-600/20 border-emerald-500 text-white shadow-lg shadow-emerald-500/10'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <span className="font-bold text-sm">{fmt.label}</span>
                    <span className="text-[10px] text-zinc-400">{fmt.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Quality & Resize options */}
            <div className="p-5 rounded-2xl bg-zinc-900/80 border border-zinc-800 space-y-4">
              <label className="text-xs font-semibold text-zinc-300 block uppercase tracking-wider">
                {lang === 'es' ? '2. Calidad y Dimensiones' : '2. Quality & Resize'}
              </label>

              {targetFormat !== 'png' && targetFormat !== 'ico' && (
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-zinc-400">
                    <span>{lang === 'es' ? 'Calidad de Compresión:' : 'Quality:'}</span>
                    <span className="font-mono text-emerald-400 font-bold">{Math.round(quality * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={1.0}
                    step={0.05}
                    value={quality}
                    onChange={(e) => setQuality(parseFloat(e.target.value))}
                    className="w-full accent-emerald-500"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <span className="text-xs text-zinc-400 block">{lang === 'es' ? 'Redimensionar Ancho Máximo:' : 'Max Width:'}</span>
                <div className="grid grid-cols-4 gap-1.5">
                  {[
                    { label: 'Auto', val: undefined },
                    { label: '1920px', val: 1920 },
                    { label: '1080px', val: 1080 },
                    { label: '512px', val: 512 },
                  ].map((dim) => (
                    <button
                      key={dim.label}
                      onClick={() => setMaxWidth(dim.val)}
                      className={`py-1.5 text-xs rounded-xl border text-center transition ${
                        maxWidth === dim.val
                          ? 'bg-emerald-600/20 border-emerald-500 text-emerald-300 font-bold'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {dim.label}
                    </button>
                  ))}
                </div>
              </div>

              {(targetFormat === 'jpeg' || targetFormat === 'bmp') && (
                <div className="space-y-1.5 pt-1">
                  <span className="text-xs text-zinc-400 block">{lang === 'es' ? 'Fondo para Transparencias:' : 'Background for Transparency:'}</span>
                  <div className="flex items-center gap-2">
                    {['#ffffff', '#000000', '#f43f5e', '#3b82f6'].map((color) => (
                      <button
                        key={color}
                        onClick={() => setBgColor(color)}
                        className={`w-7 h-7 rounded-full border-2 transition ${bgColor === color ? 'border-emerald-400 scale-110' : 'border-zinc-700'}`}
                        style={{ backgroundColor: color }}
                        title={color}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="pt-4 flex justify-end">
            <button
              onClick={handleConvert}
              disabled={isProcessing}
              className="flex items-center gap-2 px-8 py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-sm shadow-xl shadow-emerald-600/25 transition cursor-pointer"
            >
              <Repeat className="w-4 h-4" />
              <span>
                {files.length === 1
                  ? (lang === 'es' ? `Convertir a ${targetFormat.toUpperCase()}` : `Convert to ${targetFormat.toUpperCase()}`)
                  : (lang === 'es' ? `Convertir ${files.length} Imágenes (ZIP)` : `Convert ${files.length} Images (ZIP)`)}
              </span>
            </button>
          </div>
        </div>
      )}

      {resultBlob && (
        <ExportPanel
          resultBlob={resultBlob}
          fileName={outputFileName}
          fileType={isZipOutput ? 'archive' : 'image'}
          originalSize={files.reduce((a, f) => a + f.size, 0)}
          onReset={handleReset}
          suggestedTools={['pdf-img-to-pdf', 'converters']}
        />
      )}
    </div>
  );
}
