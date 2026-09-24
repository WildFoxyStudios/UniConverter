'use client';

import React, { useState } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  Camera,
  MapPin,
  Calendar,
  Sparkles,
  Download,
  RotateCcw,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { parseExifFromArrayBuffer, stripExifFromImage, ExifData } from '@/lib/image/exif-engine';
import { useI18n } from '@/lib/i18n/context';

export default function ExifRemoverPage() {
  const { lang } = useI18n();
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [exifData, setExifData] = useState<ExifData | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [sanitizedBlob, setSanitizedBlob] = useState<Blob | null>(null);
  const [cleanFileName, setCleanFileName] = useState<string>('');

  const handleFileSelect = async (selectedFile: File) => {
    setFile(selectedFile);
    setPreviewUrl(URL.createObjectURL(selectedFile));
    setSanitizedBlob(null);

    try {
      const buffer = await selectedFile.arrayBuffer();
      const parsed = parseExifFromArrayBuffer(buffer);
      setExifData(parsed);
    } catch {
      setExifData({ hasExif: false, rawTags: {} });
    }
  };

  const handleStripExif = async () => {
    if (!file) return;
    setIsProcessing(true);
    setProgress(30);

    try {
      const mime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
      setProgress(60);
      const cleanBlob = await stripExifFromImage(file, mime, 0.95);
      setProgress(100);

      const baseName = file.name.replace(/\.[^/.]+$/, '');
      const ext = mime === 'image/png' ? 'png' : 'jpg';
      setCleanFileName(`${baseName}_clean.${ext}`);
      setSanitizedBlob(cleanBlob);
    } catch (err: unknown) {
      alert((err as Error).message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(null);
    setPreviewUrl(null);
    setExifData(null);
    setSanitizedBlob(null);
    setProgress(0);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title={lang === 'es' ? 'Lector y Eliminador de Metadatos EXIF' : 'EXIF Metadata Viewer & Stripper'}
        description={
          lang === 'es'
            ? 'Inspecciona datos ocultos de cámara, ISO, exposición y GPS en tus fotos, y elimínalos con 1 clic para máxima privacidad.'
            : 'Inspect hidden camera settings, ISO, exposure, and GPS location coordinates from photos, and wipe all EXIF tags with 1-click for privacy.'
        }
        category="converters"
        categoryName={lang === 'es' ? 'Conversores' : 'Converters'}
        currentToolId="exif-remover"
      />

      <ProcessingOverlay
        isProcessing={isProcessing}
        progress={progress}
        statusText={lang === 'es' ? 'Sanitizando metadatos y re-codificando imagen...' : 'Scrubbing metadata and re-encoding image...'}
      />

      {sanitizedBlob && file ? (
        <ExportPanel
          resultBlob={sanitizedBlob}
          fileName={cleanFileName}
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
            title={lang === 'es' ? 'Arrastra una fotografía para inspeccionar metadatos' : 'Drop a photo to inspect EXIF metadata'}
            subtitle={lang === 'es' ? 'Compatible con JPG, PNG y WebP • 100% Privado en tu navegador' : 'Supports JPG, PNG, and WebP • 100% Private in your browser'}
            icon="universal"
          />
        </div>
      ) : (
        <div className="glass-panel rounded-2xl sm:rounded-3xl p-6 sm:p-8 border border-zinc-800 shadow-2xl space-y-6">
          <div className="flex flex-col md:flex-row items-center gap-6 p-4 bg-zinc-950/80 rounded-2xl border border-zinc-850">
            {previewUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewUrl}
                alt={file.name}
                className="w-32 h-32 object-cover rounded-xl border border-zinc-800 shrink-0"
              />
            )}
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-white text-base truncate">{file.name}</h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                {(file.size / 1024).toFixed(1)} KB • {file.type || 'image/jpeg'}
              </p>

              <div className="mt-3 flex items-center gap-2">
                {exifData?.hasExif ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/10 border border-amber-500/20 text-amber-400">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    {lang === 'es' ? 'Metadatos EXIF Detectados' : 'EXIF Metadata Detected'}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {lang === 'es' ? 'Sin metadatos invasivos' : 'No invasive metadata'}
                  </span>
                )}
                {exifData?.gps && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-500/10 border border-rose-500/20 text-rose-400">
                    <MapPin className="w-3.5 h-3.5" />
                    {lang === 'es' ? 'GPS Coordenadas Incluidas' : 'GPS Coordinates Present'}
                  </span>
                )}
              </div>
            </div>

            <button
              onClick={handleReset}
              className="text-xs text-zinc-400 hover:text-white px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 touch-manipulation cursor-pointer flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {lang === 'es' ? 'Cambiar foto' : 'Change photo'}
            </button>
          </div>

          {/* EXIF Data Table */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl bg-zinc-950/60 border border-zinc-850">
              <span className="text-[10px] text-zinc-500 uppercase tracking-wider block font-semibold">
                {lang === 'es' ? 'Cámara / Dispositivo' : 'Camera / Device'}
              </span>
              <span className="text-sm font-bold text-white mt-1 flex items-center gap-2">
                <Camera className="w-4 h-4 text-emerald-400" />
                {exifData?.make || exifData?.model ? `${exifData?.make || ''} ${exifData?.model || ''}`.trim() : (lang === 'es' ? 'No disponible' : 'Not available')}
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-zinc-950/60 border border-zinc-850">
              <span className="text-[10px] text-zinc-500 uppercase tracking-wider block font-semibold">
                {lang === 'es' ? 'Fecha y Hora' : 'Date & Time'}
              </span>
              <span className="text-sm font-bold text-white mt-1 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-emerald-400" />
                {exifData?.dateTimeOriginal || exifData?.dateTime || (lang === 'es' ? 'No disponible' : 'Not available')}
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-zinc-950/60 border border-zinc-850">
              <span className="text-[10px] text-zinc-500 uppercase tracking-wider block font-semibold">
                ISO / Apertura / Exposición
              </span>
              <span className="text-sm font-bold text-white mt-1 block">
                {exifData?.iso ? `ISO ${exifData.iso} • ` : ''}
                {exifData?.fNumber ? `${exifData.fNumber} • ` : ''}
                {exifData?.exposureTime || (lang === 'es' ? 'No disponible' : 'Not available')}
              </span>
            </div>

            {exifData?.gps && (
              <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 sm:col-span-2 md:col-span-3 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-rose-400 uppercase tracking-wider block font-bold">
                    {lang === 'es' ? 'Ubicación GPS Exacta de la Foto' : 'Exact Photo GPS Location'}
                  </span>
                  <span className="text-xs font-mono text-white mt-0.5 block">
                    Lat: {exifData.gps.latitude} • Lon: {exifData.gps.longitude}
                    {exifData.gps.altitude ? ` (${exifData.gps.altitude}m)` : ''}
                  </span>
                </div>
                <a
                  href={exifData.gps.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-rose-500 text-white font-bold text-xs flex items-center gap-1.5 hover:bg-rose-400 transition"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  {lang === 'es' ? 'Ver en Google Maps' : 'View on Maps'}
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            )}
          </div>

          <div className="flex justify-end pt-4 border-t border-zinc-850">
            <button
              onClick={handleStripExif}
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-black font-bold text-sm shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-2 cursor-pointer touch-manipulation min-h-[48px]"
            >
              <ShieldCheck className="w-4 h-4" />
              {lang === 'es' ? 'Eliminar Metadatos y Descargar Foto Limpia' : 'Sanitize & Download Clean Photo'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
