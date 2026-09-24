'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Camera, Film, Download, FileArchive, Play, Pause, Sparkles, Clock } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { useI18n } from '@/lib/i18n/context';
import JSZip from 'jszip';

export default function VideoFrameGrabberPage() {
  const { lang } = useI18n();
  const [file, setFile] = useState<File | null>(null);
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  // Burst capture options
  const [intervalSec, setIntervalSec] = useState<number>(2);
  const [imgFormat, setImgFormat] = useState<'png' | 'jpeg'>('png');

  // Processing & Export
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const [outputFileName, setOutputFileName] = useState<string>('');
  const [mimeType, setMimeType] = useState<string>('image/png');

  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!file) {
      setVideoSrc(null);
      setResultBlob(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setVideoSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const onLoadedMetadata = () => {
    if (!videoRef.current) return;
    setDuration(videoRef.current.duration);
  };

  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    setCurrentTime(videoRef.current.currentTime);
  };

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
    } else {
      videoRef.current.play();
      setIsPlaying(true);
    }
  };

  // Grab single frame at exact current position
  const handleGrabSingleFrame = async () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1920;
    canvas.height = video.videoHeight || 1080;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const type = imgFormat === 'png' ? 'image/png' : 'image/jpeg';

    canvas.toBlob((blob) => {
      if (blob) {
        setResultBlob(blob);
        setMimeType(type);
        const base = file?.name.replace(/\.[^/.]+$/, '') || 'frame';
        const timestamp = currentTime.toFixed(2).replace('.', '_');
        setOutputFileName(`${base}_frame_${timestamp}s.${imgFormat}`);
      }
    }, type, 0.95);
  };

  // Burst extract frames at interval
  const handleBurstExtract = async () => {
    if (!videoRef.current || duration === 0) return;
    setIsProcessing(true);
    setProgress(5);

    try {
      const video = videoRef.current;
      video.pause();
      setIsPlaying(false);

      const zip = new JSZip();
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 1920;
      canvas.height = video.videoHeight || 1080;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas not available');

      const timestamps: number[] = [];
      for (let t = 0; t < duration; t += intervalSec) {
        timestamps.push(t);
      }

      const type = imgFormat === 'png' ? 'image/png' : 'image/jpeg';
      const ext = imgFormat;

      for (let i = 0; i < timestamps.length; i++) {
        const time = timestamps[i];
        // Seek to timestamp
        video.currentTime = time;
        await new Promise<void>((resolve) => {
          const onSeeked = () => {
            video.removeEventListener('seeked', onSeeked);
            resolve();
          };
          video.addEventListener('seeked', onSeeked);
        });

        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

        const blob = await new Promise<Blob | null>((resolve) => {
          canvas.toBlob(resolve, type, 0.92);
        });

        if (blob) {
          const padNum = String(i + 1).padStart(3, '0');
          zip.file(`frame_${padNum}_${time.toFixed(1)}s.${ext}`, blob);
        }

        setProgress(Math.round(((i + 1) / timestamps.length) * 85) + 5);
      }

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      setProgress(100);
      setResultBlob(zipBlob);
      setMimeType('application/zip');
      const base = file?.name.replace(/\.[^/.]+$/, '') || 'video';
      setOutputFileName(`${base}_frames_burst.zip`);
    } catch (err) {
      console.error(err);
      alert(lang === 'es' ? 'Error al extraer fotogramas' : 'Failed to extract frames');
    } finally {
      setIsProcessing(false);
    }
  };

  const formatSeconds = (sec: number): string => {
    const mins = Math.floor(sec / 60);
    const remainder = Math.floor(sec % 60);
    const ms = Math.floor((sec % 1) * 100);
    return `${mins}:${remainder.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title={lang === 'es' ? 'Extractor de Fotogramas de Video' : 'Video Frame Grabber'}
        description={
          lang === 'es'
            ? 'Captura cualquier fotograma a resolución nativa o extrae ráfagas continuas de imágenes a intervalos empaquetadas en ZIP.'
            : 'Extract pristine video snapshots at native resolution or batch extract intervals into a downloadable ZIP.'
        }
        category="video"
        categoryName={lang === 'es' ? 'Video' : 'Video'}
        currentToolId="frame-grabber"
      />

      <ProcessingOverlay
        isProcessing={isProcessing}
        progress={progress}
        statusText={lang === 'es' ? 'Extrayendo fotogramas...' : 'Extracting frames...'}
      />

      {!file && (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            acceptedFormats={['video/mp4', 'video/webm', 'video/quicktime', 'video/x-matroska', '.mp4', '.webm', '.mov', '.mkv', '.avi']}
            onFileSelect={(f) => setFile(Array.isArray(f) ? f[0] : f)}
            title={lang === 'es' ? 'Selecciona o arrastra un video para capturar fotogramas' : 'Select or drop a video to extract frames'}
          />
        </div>
      )}

      {file && videoSrc && !resultBlob && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start animate-in fade-in duration-200">
          {/* Main Video View & Scrubber */}
          <div className="lg:col-span-8 flex flex-col items-center">
            <div className="relative border border-zinc-700/80 rounded-3xl overflow-hidden bg-black shadow-2xl w-full aspect-video flex items-center justify-center">
              <video
                ref={videoRef}
                src={videoSrc}
                onLoadedMetadata={onLoadedMetadata}
                onTimeUpdate={handleTimeUpdate}
                className="w-full h-full object-contain"
              />
            </div>

            {/* Scrubber & Playback Controls */}
            <div className="w-full mt-4 bg-zinc-900/80 border border-zinc-800 p-4 rounded-2xl space-y-3">
              <div className="flex items-center justify-between text-xs font-mono text-zinc-400">
                <span className="text-white font-bold">{formatSeconds(currentTime)}</span>
                <span>{formatSeconds(duration)}</span>
              </div>

              <input
                type="range"
                min="0"
                max={duration || 100}
                step="0.01"
                value={currentTime}
                onChange={(e) => {
                  if (videoRef.current) {
                    const t = parseFloat(e.target.value);
                    videoRef.current.currentTime = t;
                    setCurrentTime(t);
                  }
                }}
                className="w-full accent-indigo-500 cursor-pointer"
              />

              <div className="flex items-center justify-center gap-3">
                <button
                  onClick={togglePlay}
                  className="p-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/25 transition cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-white" />}
                </button>
              </div>
            </div>
          </div>

          {/* Action Sidebar */}
          <div className="lg:col-span-4 space-y-6 bg-zinc-900/60 border border-zinc-800 p-6 rounded-3xl backdrop-blur-xl">
            {/* Format Selector */}
            <div>
              <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2 block">
                {lang === 'es' ? 'Formato de Fotograma' : 'Frame Format'}
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setImgFormat('png')}
                  className={`py-2 rounded-xl text-xs font-bold uppercase transition cursor-pointer ${
                    imgFormat === 'png' ? 'bg-indigo-600 text-white' : 'bg-zinc-800 text-zinc-400'
                  }`}
                >
                  PNG (Lossless)
                </button>
                <button
                  onClick={() => setImgFormat('jpeg')}
                  className={`py-2 rounded-xl text-xs font-bold uppercase transition cursor-pointer ${
                    imgFormat === 'jpeg' ? 'bg-indigo-600 text-white' : 'bg-zinc-800 text-zinc-400'
                  }`}
                >
                  JPG
                </button>
              </div>
            </div>

            {/* Action 1: Capture Current */}
            <div className="p-4 bg-zinc-950/60 border border-zinc-800 rounded-2xl space-y-2">
              <span className="text-xs font-bold text-white block">
                {lang === 'es' ? 'Captura Instantánea' : 'Single Frame Snapshot'}
              </span>
              <p className="text-[11px] text-zinc-400">
                {lang === 'es'
                  ? 'Guarda el fotograma actual en su resolución nativa.'
                  : 'Save current video frame at native resolution.'}
              </p>
              <button
                onClick={handleGrabSingleFrame}
                className="w-full mt-2 py-3 px-4 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs shadow-lg shadow-purple-600/25 flex items-center justify-center gap-2 cursor-pointer transition hover:scale-[1.01]"
              >
                <Camera className="w-4 h-4" />
                <span>{lang === 'es' ? 'Capturar Fotograma Actual' : 'Capture Current Frame'}</span>
              </button>
            </div>

            {/* Action 2: Burst Extract Interval */}
            <div className="p-4 bg-zinc-950/60 border border-zinc-800 rounded-2xl space-y-3">
              <span className="text-xs font-bold text-white block">
                {lang === 'es' ? 'Extracción por Ráfaga (ZIP)' : 'Interval Burst (ZIP)'}
              </span>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-zinc-400">{lang === 'es' ? 'Intervalo' : 'Interval'}</span>
                  <span className="text-white font-mono font-bold">1 frame / {intervalSec}s</span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="10"
                  step="0.5"
                  value={intervalSec}
                  onChange={(e) => setIntervalSec(parseFloat(e.target.value))}
                  className="w-full accent-indigo-500 cursor-pointer"
                />
              </div>

              <button
                onClick={handleBurstExtract}
                className="w-full py-3 px-4 rounded-xl bg-zinc-800 hover:bg-zinc-750 text-white font-bold text-xs border border-zinc-700 flex items-center justify-center gap-2 cursor-pointer transition"
              >
                <FileArchive className="w-4 h-4 text-emerald-400" />
                <span>{lang === 'es' ? 'Extraer Ráfaga a ZIP' : 'Burst Extract to ZIP'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {resultBlob && (
        <ExportPanel
          resultBlob={resultBlob}
          fileName={outputFileName}
          fileType={mimeType === 'application/zip' ? 'archive' : 'image'}
          onReset={() => {
            setFile(null);
            setResultBlob(null);
          }}
          suggestedTools={['video-trim', 'converters', 'video-converter']}
        />
      )}
    </div>
  );
}
