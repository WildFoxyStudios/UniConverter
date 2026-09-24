'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Repeat,
  Image as ImageIcon,
  Music,
  Film,
  Minimize2,
  Crop,
  Wand2,
  Sparkles,
  Globe,
  ShieldCheck,
  Eraser,
} from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { fileToAudioBuffer, audioBufferToWav } from '@/lib/audio/audio-engine';
import { useI18n } from '@/lib/i18n/context';

export default function UniversalConverterPage() {
  const { lang, t } = useI18n();
  const [file, setFile] = useState<File | null>(null);
  const [fileCategory, setFileCategory] = useState<'image' | 'audio' | 'video' | 'other'>('image');
  const [targetFormat, setTargetFormat] = useState<string>('webp');
  const [quality, setQuality] = useState<number>(0.9);

  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);

  const handleFileSelect = (selectedFile: File) => {
    setFile(selectedFile);
    if (selectedFile.type.startsWith('image/')) {
      setFileCategory('image');
      setTargetFormat(selectedFile.type.includes('png') ? 'webp' : 'png');
    } else if (selectedFile.type.startsWith('audio/')) {
      setFileCategory('audio');
      setTargetFormat('wav');
    } else if (selectedFile.type.startsWith('video/')) {
      setFileCategory('video');
      setTargetFormat('wav'); // Extract audio
    } else {
      setFileCategory('other');
      setTargetFormat('zip');
    }
  };

  const handleConvert = async () => {
    if (!file) return;
    setIsProcessing(true);
    setProgress(30);

    try {
      if (fileCategory === 'image') {
        const img = new window.Image();
        const url = URL.createObjectURL(file);
        img.src = url;

        await new Promise((resolve, reject) => {
          img.onload = resolve;
          img.onerror = reject;
        });

        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas not available');

        if (targetFormat === 'jpeg') {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        ctx.drawImage(img, 0, 0);

        setProgress(70);

        const mimeType = targetFormat === 'jpeg' ? 'image/jpeg' : targetFormat === 'webp' ? 'image/webp' : 'image/png';
        const blob = await new Promise<Blob>((resolve) => {
          canvas.toBlob((b) => resolve(b || new Blob()), mimeType, quality);
        });

        setProgress(100);
        setResultBlob(blob);
      } else if (fileCategory === 'audio' || fileCategory === 'video') {
        setProgress(40);
        const audioBuffer = await fileToAudioBuffer(file);
        setProgress(75);
        const wavBlob = audioBufferToWav(audioBuffer);
        setProgress(100);
        setResultBlob(wavBlob);
      } else {
        // Fallback pass-through
        setResultBlob(file);
      }
    } catch (err) {
      console.error(err);
      alert(lang === 'es' ? 'Error al convertir el archivo.' : 'Error converting file.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setResultBlob(null);
    setProgress(0);
  };

  const title = lang === 'es' ? 'Conversor Universal de Formatos' : 'Universal Format Converter';
  const description =
    lang === 'es'
      ? 'Convierte imágenes (PNG, JPG, WebP), audios y extrae sonido de videos sin límites de peso.'
      : 'Convert images (PNG, JPG, WebP), audios and extract audio from videos without file size limits.';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <ToolHeader
        title={title}
        description={description}
        category="converters"
        categoryName={lang === 'es' ? 'Conversores' : 'Converters'}
        currentToolId="converters"
      />

      {/* Converter Suite Navigation */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mb-8">
        <Link
          href="/converters/image-converter"
          className="p-3 rounded-2xl bg-zinc-900/80 hover:bg-zinc-850 border border-zinc-800 hover:border-emerald-500/40 transition flex items-center gap-3 group"
        >
          <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <ImageIcon className="w-4 h-4" />
          </div>
          <div className="text-left">
            <span className="text-xs font-bold text-white block group-hover:text-emerald-400 transition-colors">
              {lang === 'es' ? 'Convertidor Imágenes' : 'Image Converter'}
            </span>
            <span className="text-[10px] text-zinc-400">WebP, PNG, JPG, ICO</span>
          </div>
        </Link>

        <Link
          href="/converters/image-compressor"
          className="p-3 rounded-2xl bg-zinc-900/80 hover:bg-zinc-850 border border-zinc-800 hover:border-teal-500/40 transition flex items-center gap-3 group"
        >
          <div className="w-8 h-8 rounded-xl bg-teal-500/10 text-teal-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <Minimize2 className="w-4 h-4" />
          </div>
          <div className="text-left">
            <span className="text-xs font-bold text-white block group-hover:text-teal-400 transition-colors">
              {lang === 'es' ? 'Compresor Imágenes' : 'Image Compressor'}
            </span>
            <span className="text-[10px] text-zinc-400">{lang === 'es' ? 'Ahorro hasta 80%' : 'Save up to 80%'}</span>
          </div>
        </Link>

        <Link
          href="/converters/image-crop"
          className="p-3 rounded-2xl bg-zinc-900/80 hover:bg-zinc-850 border border-zinc-800 hover:border-emerald-500/40 transition flex items-center gap-3 group"
        >
          <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <Crop className="w-4 h-4" />
          </div>
          <div className="text-left">
            <span className="text-xs font-bold text-white block group-hover:text-emerald-400 transition-colors">
              {lang === 'es' ? 'Recortar y Redimensionar' : 'Crop & Resize'}
            </span>
            <span className="text-[10px] text-zinc-400">1:1, 9:16, 16:9</span>
          </div>
        </Link>

        <Link
          href="/converters/favicon-generator"
          className="p-3 rounded-2xl bg-zinc-900/80 hover:bg-zinc-850 border border-zinc-800 hover:border-cyan-500/40 transition flex items-center gap-3 group"
        >
          <div className="w-8 h-8 rounded-xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <Globe className="w-4 h-4" />
          </div>
          <div className="text-left">
            <span className="text-xs font-bold text-white block group-hover:text-cyan-400 transition-colors">
              {lang === 'es' ? 'Generador Favicon' : 'Favicon Generator'}
            </span>
            <span className="text-[10px] text-zinc-400">Web, iOS, Android, PWA</span>
          </div>
        </Link>

        <Link
          href="/converters/photo-filters"
          className="p-3 rounded-2xl bg-zinc-900/80 hover:bg-zinc-850 border border-zinc-800 hover:border-emerald-500/40 transition flex items-center gap-3 group"
        >
          <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <Wand2 className="w-4 h-4" />
          </div>
          <div className="text-left">
            <span className="text-xs font-bold text-white block group-hover:text-emerald-400 transition-colors">
              {lang === 'es' ? 'Filtros y Ajustes' : 'Photo Filters'}
            </span>
            <span className="text-[10px] text-zinc-400">{lang === 'es' ? 'Ajustes en vivo' : 'Live adjustments'}</span>
          </div>
        </Link>

        <Link
          href="/converters/meme-generator"
          className="p-3 rounded-2xl bg-zinc-900/80 hover:bg-zinc-850 border border-zinc-800 hover:border-pink-500/40 transition flex items-center gap-3 group"
        >
          <div className="w-8 h-8 rounded-xl bg-pink-500/10 text-pink-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="text-left">
            <span className="text-xs font-bold text-white block group-hover:text-pink-400 transition-colors">
              {lang === 'es' ? 'Generador de Memes' : 'Meme Generator'}
            </span>
            <span className="text-[10px] text-zinc-400">{lang === 'es' ? 'Texto Impact PNG' : 'Impact text PNG'}</span>
          </div>
        </Link>

        <Link
          href="/video/converter"
          className="p-3 rounded-2xl bg-zinc-900/80 hover:bg-zinc-850 border border-zinc-800 hover:border-purple-500/40 transition flex items-center gap-3 group"
        >
          <div className="w-8 h-8 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <Film className="w-4 h-4" />
          </div>
          <div className="text-left">
            <span className="text-xs font-bold text-white block group-hover:text-purple-400 transition-colors">
              {lang === 'es' ? 'Convertidor Video' : 'Video Converter'}
            </span>
            <span className="text-[10px] text-zinc-400">MP4, WebM, GIF, WAV</span>
          </div>
        </Link>

        <Link
          href="/audio/converter"
          className="p-3 rounded-2xl bg-zinc-900/80 hover:bg-zinc-850 border border-zinc-800 hover:border-amber-500/40 transition flex items-center gap-3 group"
        >
          <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <Music className="w-4 h-4" />
          </div>
          <div className="text-left">
            <span className="text-xs font-bold text-white block group-hover:text-amber-400 transition-colors">
              {lang === 'es' ? 'Convertidor Audio' : 'Audio Converter'}
            </span>
            <span className="text-[10px] text-zinc-400">MP3, WAV, OGG, AAC</span>
          </div>
        </Link>

        <Link
          href="/converters/exif-remover"
          className="p-3 rounded-2xl bg-zinc-900/80 hover:bg-zinc-850 border border-zinc-800 hover:border-emerald-500/40 transition flex items-center gap-3 group"
        >
          <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div className="text-left">
            <span className="text-xs font-bold text-white block group-hover:text-emerald-400 transition-colors">
              {lang === 'es' ? 'Metadatos EXIF' : 'EXIF Stripper'}
            </span>
            <span className="text-[10px] text-zinc-400">{lang === 'es' ? 'GPS, Cámara y Sanitizar' : 'GPS, Camera & Scrub'}</span>
          </div>
        </Link>

        <Link
          href="/converters/background-remover"
          className="p-3 rounded-2xl bg-zinc-900/80 hover:bg-zinc-850 border border-zinc-800 hover:border-emerald-500/40 transition flex items-center gap-3 group"
        >
          <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="text-left">
            <span className="text-xs font-bold text-white block group-hover:text-emerald-400 transition-colors">
              {lang === 'es' ? 'Quitar Fondo' : 'Remove Background'}
            </span>
            <span className="text-[10px] text-zinc-400">{lang === 'es' ? 'PNG Transparente' : 'Transparent PNG'}</span>
          </div>
        </Link>

        <Link
          href="/converters/watermark-remover"
          className="p-3 rounded-2xl bg-zinc-900/80 hover:bg-zinc-850 border border-zinc-800 hover:border-rose-500/40 transition flex items-center gap-3 group"
        >
          <div className="w-8 h-8 rounded-xl bg-rose-500/10 text-rose-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <Eraser className="w-4 h-4" />
          </div>
          <div className="text-left">
            <span className="text-xs font-bold text-white block group-hover:text-rose-400 transition-colors">
              {lang === 'es' ? 'Quitar Marca de Agua' : 'Remove Watermark'}
            </span>
            <span className="text-[10px] text-zinc-400">{lang === 'es' ? 'Inpainting armónico' : 'Harmonic Inpainting'}</span>
          </div>
        </Link>
      </div>

      <ProcessingOverlay
        isProcessing={isProcessing}
        progress={progress}
        statusText={lang === 'es' ? 'Codificando a nuevo formato...' : 'Encoding into new format...'}
      />

      {resultBlob && file ? (
        <ExportPanel
          resultBlob={resultBlob}
          fileName={`${file.name.replace(/\.[^/.]+$/, '')}.${targetFormat}`}
          fileType={fileCategory === 'image' ? 'image' : 'audio'}
          originalSize={file.size}
          onReset={handleReset}
          suggestedTools={['pdf-img-to-pdf', 'audio-cutter']}
        />
      ) : !file ? (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            onFileSelected={handleFileSelect}
            title={lang === 'es' ? 'Selecciona o arrastra cualquier archivo para convertir' : 'Select or drag any file to convert'}
            subtitle={lang === 'es' ? 'Compatible con imágenes PNG/JPG/WebP, canciones y videos' : 'Compatible with PNG/JPG/WebP images, audio songs, and videos'}
            icon="universal"
          />
        </div>
      ) : (
        <div className="glass-panel rounded-2xl sm:rounded-3xl p-5 sm:p-8 border border-zinc-800 shadow-2xl space-y-6">
          <div className="p-4 bg-zinc-950/80 rounded-2xl border border-zinc-850 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center font-bold">
                {fileCategory === 'image' ? <ImageIcon className="w-5 h-5" /> : fileCategory === 'audio' ? <Music className="w-5 h-5" /> : <Film className="w-5 h-5" />}
              </div>
              <div>
                <h3 className="font-bold text-white text-sm truncate max-w-xs sm:max-w-md">{file.name}</h3>
                <p className="text-xs text-zinc-400 capitalize">
                  {fileCategory} {lang === 'es' ? 'detectado' : 'detected'}
                </p>
              </div>
            </div>
            <button
              onClick={handleReset}
              className="text-xs text-zinc-400 hover:text-white px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 touch-manipulation cursor-pointer"
            >
              {t('common.changeFile')}
            </button>
          </div>

          {/* Format selection */}
          <div className="p-4 bg-zinc-950/80 rounded-2xl border border-zinc-850">
            <label className="text-xs text-zinc-400 block mb-2 font-semibold">
              {lang === 'es' ? 'Convertir a:' : 'Convert to:'}
            </label>
            <div className="flex flex-wrap gap-2">
              {fileCategory === 'image' &&
                ['webp', 'png', 'jpeg'].map((fmt) => (
                  <button
                    key={fmt}
                    onClick={() => setTargetFormat(fmt)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold uppercase transition-all cursor-pointer touch-manipulation min-h-[40px] ${
                      targetFormat === fmt
                        ? 'bg-emerald-500 text-black shadow-md'
                        : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800'
                    }`}
                  >
                    {fmt} {fmt === 'webp' ? `(${lang === 'es' ? 'Recomendado' : 'Recommended'})` : ''}
                  </button>
                ))}

              {(fileCategory === 'audio' || fileCategory === 'video') &&
                ['wav', 'mp3'].map((fmt) => (
                  <button
                    key={fmt}
                    onClick={() => setTargetFormat(fmt)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold uppercase transition-all cursor-pointer touch-manipulation min-h-[40px] ${
                      targetFormat === fmt
                        ? 'bg-emerald-500 text-black shadow-md'
                        : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800'
                    }`}
                  >
                    {fmt} {fileCategory === 'video' ? `(${lang === 'es' ? 'Extraer Audio' : 'Extract Audio'})` : ''}
                  </button>
                ))}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              onClick={handleConvert}
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-black font-bold text-sm shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-2 cursor-pointer touch-manipulation min-h-[48px]"
            >
              <Repeat className="w-4 h-4" />
              {lang === 'es' ? 'Convertir Archivo Ahora' : 'Convert File Now'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
