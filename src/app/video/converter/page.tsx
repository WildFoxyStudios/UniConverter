'use client';

import React, { useState } from 'react';
import { Repeat, Film, Settings2, Sliders, Volume2, VolumeX, Sparkles, Check, Download } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { transcodeVideo, getVideoMetadata, VideoMetadata } from '@/lib/video/video-engine';
import { fileToAudioBuffer, audioBufferToWav } from '@/lib/audio/audio-engine';
import { useI18n } from '@/lib/i18n/context';

export default function VideoConverterPage() {
  const { lang, t } = useI18n();
  const [file, setFile] = useState<File | null>(null);
  const [metadata, setMetadata] = useState<VideoMetadata | null>(null);

  // Conversion settings
  const [format, setFormat] = useState<'mp4' | 'webm' | 'gif' | 'wav'>('mp4');
  const [resolution, setResolution] = useState<'original' | '1080p' | '720p' | '480p' | '360p'>('original');
  const [bitrate, setBitrate] = useState<number>(2500000);
  const [fps, setFps] = useState<number>(30);
  const [muteAudio, setMuteAudio] = useState<boolean>(false);

  // Processing state
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);

  const handleFileSelect = async (selectedFile: File) => {
    setFile(selectedFile);
    try {
      const meta = await getVideoMetadata(selectedFile);
      setMetadata(meta);
    } catch {
      // non-blocking
    }
  };

  const handleConvert = async () => {
    if (!file) return;
    setIsProcessing(true);
    setProgress(5);

    try {
      if (format === 'wav') {
        setProgress(25);
        const audioBuffer = await fileToAudioBuffer(file);
        setProgress(75);
        const wav = audioBufferToWav(audioBuffer);
        setProgress(100);
        setResultBlob(wav);
      } else {
        const converted = await transcodeVideo(file, {
          format,
          resolution,
          fps,
          bitrate,
          muteAudio,
          onProgress: (p) => setProgress(p),
        });
        setResultBlob(converted);
      }
    } catch (err: unknown) {
      console.error(err);
      alert(lang === 'es' ? 'Error al convertir el video: ' + (err as Error).message : 'Error converting video: ' + (err as Error).message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setMetadata(null);
    setResultBlob(null);
    setProgress(0);
  };

  const outExtension = format === 'wav' ? 'wav' : format === 'gif' ? 'gif' : format === 'mp4' ? 'mp4' : 'webm';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title={lang === 'es' ? 'Convertidor de Video' : 'Video Converter'}
        description={
          lang === 'es'
            ? 'Convierte videos entre formatos MP4, WebM y GIF animado con ajuste de resolución y calidad en tu navegador.'
            : 'Convert videos between MP4, WebM, and animated GIF with resolution, framerate, and bitrate controls in your browser.'
        }
        category="video"
        categoryName={lang === 'es' ? 'Herramientas de Video' : 'Video Tools'}
        currentToolId="video-converter"
      />

      <ProcessingOverlay
        isProcessing={isProcessing}
        progress={progress}
        statusText={
          lang === 'es'
            ? `Transcodificando video a formato ${format.toUpperCase()} (${progress}%)...`
            : `Transcoding video to ${format.toUpperCase()} (${progress}%)...`
        }
      />

      {!file && (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            onFileSelect={handleFileSelect}
            acceptedFormats={['video/mp4', 'video/webm', 'video/quicktime', 'video/x-matroska', '.mp4', '.webm', '.mov', '.mkv', '.avi']}
            title={lang === 'es' ? 'Arrastra un video para convertirlo' : 'Drop a video to convert'}
            subtitle={lang === 'es' ? 'Soporta MP4, WebM, MOV, MKV, AVI' : 'Supports MP4, WebM, MOV, MKV, AVI'}
            icon="video"
          />
        </div>
      )}

      {file && !resultBlob && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* File details card */}
          <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
                <Film className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-white truncate max-w-xs sm:max-w-md">{file.name}</h4>
                <p className="text-xs text-zinc-400">
                  {(file.size / (1024 * 1024)).toFixed(2)} MB
                  {metadata && ` • ${metadata.width}x${metadata.height} • ${metadata.duration.toFixed(1)}s`}
                </p>
              </div>
            </div>
            <button
              onClick={handleReset}
              className="text-xs text-zinc-400 hover:text-white px-3 py-1.5 rounded-lg hover:bg-zinc-800 transition"
            >
              {lang === 'es' ? 'Cambiar Video' : 'Change Video'}
            </button>
          </div>

          {/* Settings Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Target format */}
            <div className="p-5 rounded-2xl bg-zinc-900/80 border border-zinc-800 space-y-3">
              <label className="text-xs font-semibold text-zinc-300 block uppercase tracking-wider">
                {lang === 'es' ? '1. Formato de Destino' : '1. Target Format'}
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { id: 'mp4', label: 'MP4', desc: 'H.264 / AAC' },
                  { id: 'webm', label: 'WebM', desc: 'VP9 / Opus' },
                  { id: 'gif', label: 'GIF', desc: 'Animado' },
                  { id: 'wav', label: 'WAV', desc: 'Solo Audio' },
                ].map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setFormat(item.id as typeof format)}
                    className={`p-3 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1 ${
                      format === item.id
                        ? 'bg-purple-600/20 border-purple-500 text-white shadow-lg shadow-purple-500/10'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700'
                    }`}
                  >
                    <span className="font-bold text-sm">{item.label}</span>
                    <span className="text-[10px] text-zinc-400">{item.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Resolution */}
            <div className="p-5 rounded-2xl bg-zinc-900/80 border border-zinc-800 space-y-3">
              <label className="text-xs font-semibold text-zinc-300 block uppercase tracking-wider">
                {lang === 'es' ? '2. Resolución de Salida' : '2. Output Resolution'}
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                {[
                  { id: 'original', label: 'Original' },
                  { id: '1080p', label: '1080p' },
                  { id: '720p', label: '720p' },
                  { id: '480p', label: '480p' },
                  { id: '360p', label: '360p' },
                ].map((res) => (
                  <button
                    key={res.id}
                    onClick={() => setResolution(res.id as typeof resolution)}
                    className={`py-2 px-1 rounded-xl text-xs font-medium border text-center transition ${
                      resolution === res.id
                        ? 'bg-purple-600/20 border-purple-500 text-purple-300 font-bold'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {res.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Quality & Bitrate */}
            {format !== 'wav' && format !== 'gif' && (
              <div className="p-5 rounded-2xl bg-zinc-900/80 border border-zinc-800 space-y-3">
                <label className="text-xs font-semibold text-zinc-300 block uppercase tracking-wider">
                  {lang === 'es' ? '3. Calidad & Bitrate' : '3. Quality & Bitrate'}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { val: 5000000, label: lang === 'es' ? 'Alta (5M)' : 'High (5M)' },
                    { val: 2500000, label: lang === 'es' ? 'Media (2.5M)' : 'Medium (2.5M)' },
                    { val: 1000000, label: lang === 'es' ? 'Ligera (1M)' : 'Low (1M)' },
                  ].map((b) => (
                    <button
                      key={b.val}
                      onClick={() => setBitrate(b.val)}
                      className={`py-2.5 px-2 rounded-xl text-xs border text-center transition ${
                        bitrate === b.val
                          ? 'bg-purple-600/20 border-purple-500 text-purple-300 font-bold'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {b.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Framerate & Audio options */}
            {format !== 'wav' && (
              <div className="p-5 rounded-2xl bg-zinc-900/80 border border-zinc-800 space-y-3">
                <label className="text-xs font-semibold text-zinc-300 block uppercase tracking-wider">
                  {lang === 'es' ? '4. Opciones de Cuadros y Audio' : '4. Framerate & Audio'}
                </label>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5">
                    {[60, 30, 24, 15].map((rate) => (
                      <button
                        key={rate}
                        onClick={() => setFps(rate)}
                        className={`px-3 py-1.5 rounded-lg text-xs border transition ${
                          fps === rate
                            ? 'bg-purple-600/20 border-purple-500 text-purple-300 font-bold'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        {rate} fps
                      </button>
                    ))}
                  </div>

                  <button
                    onClick={() => setMuteAudio(!muteAudio)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs border transition ${
                      muteAudio
                        ? 'bg-rose-500/20 border-rose-500 text-rose-300'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-300'
                    }`}
                  >
                    {muteAudio ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                    <span>{muteAudio ? (lang === 'es' ? 'Silenciado' : 'Muted') : (lang === 'es' ? 'Con Audio' : 'With Audio')}</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Action button */}
          <div className="pt-4 flex justify-end">
            <button
              onClick={handleConvert}
              disabled={isProcessing}
              className="flex items-center gap-2 px-8 py-3.5 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-sm shadow-xl shadow-purple-600/25 transition cursor-pointer"
            >
              <Repeat className="w-4 h-4" />
              <span>{lang === 'es' ? `Convertir a ${format.toUpperCase()}` : `Convert to ${format.toUpperCase()}`}</span>
            </button>
          </div>
        </div>
      )}

      {resultBlob && file && (
        <ExportPanel
          resultBlob={resultBlob}
          fileName={`${file.name.replace(/\.[^/.]+$/, '')}.${outExtension}`}
          fileType={format === 'gif' ? 'image' : format === 'wav' ? 'audio' : 'video'}
          originalSize={file.size}
          onReset={handleReset}
          suggestedTools={['video-trim', 'video-crop', 'video-speed']}
        />
      )}
    </div>
  );
}
