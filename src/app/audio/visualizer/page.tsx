'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Music,
  Play,
  Pause,
  Video,
  Image as ImageIcon,
  Palette,
  Sparkles,
  Layers,
  Download,
  RotateCcw,
} from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { useI18n } from '@/lib/i18n/context';
import {
  VisualizerMode,
  VisualizerTheme,
  AspectRatioMode,
  VisualizerConfig,
  drawVisualizerFrame,
} from '@/lib/audio/audio-visualizer-engine';

export default function AudioVisualizerPage() {
  const { lang } = useI18n();

  // Audio file & element state
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);

  // Visualizer configuration
  const [mode, setMode] = useState<VisualizerMode>('bars');
  const [theme, setTheme] = useState<VisualizerTheme>('neon-teal');
  const [aspectRatio, setAspectRatio] = useState<AspectRatioMode>('16:9');
  const [trackTitle, setTrackTitle] = useState<string>('My Track');
  const [artistName, setArtistName] = useState<string>('UniConverter Music');
  const [bgImageUrl, setBgImageUrl] = useState<string | null>(null);

  // Export & recording
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordProgress, setRecordProgress] = useState<number>(0);
  const [videoResult, setVideoResult] = useState<{ blob: Blob; fileName: string; size: number } | null>(null);

  // Refs
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const bgImageRef = useRef<HTMLImageElement | null>(null);
  const animFrameRef = useRef<number | null>(null);

  const handleAudioSelect = (file: File) => {
    setAudioFile(file);
    const url = URL.createObjectURL(file);
    setAudioUrl(url);
    setVideoResult(null);

    // Auto extract title from filename
    const cleanTitle = file.name.replace(/\.[^/.]+$/, '');
    setTrackTitle(cleanTitle);
  };

  const handleBgImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setBgImageUrl(url);

    const img = new Image();
    img.src = url;
    img.onload = () => {
      bgImageRef.current = img;
    };
  };

  // Init Web Audio Analyzer
  const initAudioGraph = () => {
    if (!audioRef.current) return;
    if (!audioCtxRef.current) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.8;

      try {
        const src = ctx.createMediaElementSource(audioRef.current);
        src.connect(analyser);
        analyser.connect(ctx.destination);
        sourceRef.current = src;
      } catch {
        // Source might already be connected
      }

      audioCtxRef.current = ctx;
      analyserRef.current = analyser;
    }

    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume();
    }
  };

  const togglePlay = () => {
    if (!audioRef.current) return;
    initAudioGraph();

    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
  };

  // Continuous visualizer render loop
  useEffect(() => {
    let active = true;

    const render = () => {
      if (!active) return;

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const bufferLength = analyserRef.current?.frequencyBinCount || 128;
          const freqData = new Uint8Array(bufferLength);
          const waveData = new Uint8Array(bufferLength);

          if (analyserRef.current && isPlaying) {
            analyserRef.current.getByteFrequencyData(freqData);
            analyserRef.current.getByteTimeDomainData(waveData);
          } else {
            // Draw gentle resting wave when paused
            for (let i = 0; i < bufferLength; i++) {
              waveData[i] = 128 + Math.sin(i * 0.1) * 8;
              freqData[i] = Math.max(0, 20 - i * 0.2);
            }
          }

          const config: VisualizerConfig = {
            mode,
            theme,
            aspectRatio,
            trackTitle,
            artistName,
            backgroundImageUrl: bgImageUrl,
          };

          drawVisualizerFrame(
            ctx,
            canvas.width,
            canvas.height,
            freqData,
            waveData,
            config,
            bgImageRef.current
          );
        }
      }

      animFrameRef.current = requestAnimationFrame(render);
    };

    animFrameRef.current = requestAnimationFrame(render);

    return () => {
      active = false;
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isPlaying, mode, theme, aspectRatio, trackTitle, artistName, bgImageUrl]);

  // Export video via MediaRecorder
  const handleExportVideo = async () => {
    if (!audioRef.current || !canvasRef.current || !audioFile) return;
    const audio = audioRef.current;
    const canvas = canvasRef.current;

    initAudioGraph();
    setIsRecording(true);
    setRecordProgress(0);

    const canvasStream = canvas.captureStream(30);

    // Audio stream
    let combinedStream: MediaStream = canvasStream;
    if (audioCtxRef.current) {
      const dest = audioCtxRef.current.createMediaStreamDestination();
      analyserRef.current?.connect(dest);
      const audioTrack = dest.stream.getAudioTracks()[0];
      if (audioTrack) {
        combinedStream = new MediaStream([...canvasStream.getVideoTracks(), audioTrack]);
      }
    }

    const mimeType = MediaRecorder.isTypeSupported('video/mp4;codecs=avc1')
      ? 'video/mp4;codecs=avc1'
      : MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : 'video/webm';

    const recorder = new MediaRecorder(combinedStream, { mimeType });
    const chunks: Blob[] = [];

    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };

    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: mimeType });
      const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
      setVideoResult({
        blob,
        fileName: `${trackTitle.toLowerCase().replace(/\s+/g, '_')}_visualizer.${ext}`,
        size: blob.size,
      });
      setIsRecording(false);
    };

    recorder.start(100);

    audio.currentTime = 0;
    await audio.play();

    const progressInterval = setInterval(() => {
      if (!audio || audio.ended || audio.currentTime >= audio.duration) {
        clearInterval(progressInterval);
        if (recorder.state === 'recording') recorder.stop();
        audio.pause();
      } else {
        const pct = Math.min(100, Math.round((audio.currentTime / audio.duration) * 100));
        setRecordProgress(pct);
      }
    }, 200);
  };

  const handleReset = () => {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    if (bgImageUrl) URL.revokeObjectURL(bgImageUrl);
    setAudioFile(null);
    setAudioUrl(null);
    setVideoResult(null);
    setIsPlaying(false);
  };

  const canvasWidth = aspectRatio === '16:9' ? 1280 : 800;
  const canvasHeight = aspectRatio === '16:9' ? 720 : 800;

  return (
    <div className="max-w-5xl mx-auto space-y-6 px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <ToolHeader
        title={lang === 'es' ? 'Visualizador de Audio a Vídeo' : 'Audio Waveform Visualizer to Video'}
        description={
          lang === 'es'
            ? 'Transforma tu música y podcasts en atractivos vídeos con barras de espectro, anillos radiales u ondas, listos para YouTube e Instagram.'
            : 'Convert your music, podcasts, or beats into stunning animated visualizer videos with neon spectrum bars or radial waves.'
        }
        category="audio"
        categoryName={lang === 'es' ? 'Herramientas de Audio' : 'Audio Tools'}
        currentToolId="audio-visualizer"
      />

      <ProcessingOverlay
        isProcessing={isRecording}
        progress={recordProgress}
        statusText={
          lang === 'es'
            ? `Grabando vídeo del visualizador (${recordProgress}%)...`
            : `Rendering audio visualizer video (${recordProgress}%)...`
        }
      />

      {audioUrl && (
        <audio
          ref={audioRef}
          src={audioUrl}
          onTimeUpdate={() => audioRef.current && setCurrentTime(audioRef.current.currentTime)}
          onLoadedMetadata={() => audioRef.current && setDuration(audioRef.current.duration)}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onEnded={() => setIsPlaying(false)}
          className="hidden"
        />
      )}

      {!audioUrl ? (
        <SmartDropzone
          acceptedFormats={['audio/*', '.mp3', '.wav', '.ogg', '.m4a', '.flac']}
          onFileSelect={handleAudioSelect}
          title={lang === 'es' ? 'Arrastra un archivo de audio' : 'Drop an audio file here'}
          subtitle={
            lang === 'es'
              ? 'Soporta MP3, WAV, OGG, AAC, FLAC. Procesamiento 100% en tu navegador.'
              : 'Supports MP3, WAV, OGG, AAC, FLAC. 100% private in your browser.'
          }
          icon="audio"
        />
      ) : (
        <div className="space-y-6">
          {/* Main Canvas Visualizer Display */}
          <div className="relative mx-auto rounded-3xl overflow-hidden border border-zinc-700/80 shadow-2xl bg-zinc-950 flex items-center justify-center p-2">
            <canvas
              ref={canvasRef}
              width={canvasWidth}
              height={canvasHeight}
              className={`w-full max-h-[55vh] object-contain rounded-2xl shadow-inner ${
                aspectRatio === '1:1' ? 'max-w-md' : 'max-w-4xl'
              }`}
            />
          </div>

          {/* Audio Player Controls Bar */}
          <div className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center gap-4">
            <button
              type="button"
              onClick={togglePlay}
              className="w-12 h-12 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center font-bold shadow-lg transition-all"
            >
              {isPlaying ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current ml-0.5" />}
            </button>

            <div className="flex-1">
              <input
                type="range"
                min={0}
                max={duration || 100}
                step={0.1}
                value={currentTime}
                onChange={(e) => {
                  if (audioRef.current) {
                    audioRef.current.currentTime = parseFloat(e.target.value);
                    setCurrentTime(parseFloat(e.target.value));
                  }
                }}
                className="w-full h-2 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-teal-400"
              />
            </div>

            <div className="text-xs font-mono text-zinc-400">
              {Math.floor(currentTime)}s / {Math.floor(duration)}s
            </div>
          </div>

          {/* Configuration Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Visualizer Mode & Theme */}
            <div className="p-5 rounded-2xl bg-zinc-900/70 border border-zinc-800 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-teal-400" />
                <span>{lang === 'es' ? 'Estilo de Visualización' : 'Visualizer Style'}</span>
              </h3>

              <div className="space-y-2">
                <label className="block text-xs text-zinc-400">{lang === 'es' ? 'Patrón Animado' : 'Animation Pattern'}</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['bars', 'circle', 'wave'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMode(m)}
                      className={`py-2 px-2 text-xs font-semibold rounded-xl border transition-all ${
                        mode === m
                          ? 'bg-teal-500/20 border-teal-500 text-teal-300'
                          : 'bg-zinc-800 border-zinc-700 text-zinc-300 hover:border-zinc-600'
                      }`}
                    >
                      {m === 'bars' ? 'Barras' : m === 'circle' ? 'Radial' : 'Onda'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs text-zinc-400">{lang === 'es' ? 'Paleta de Color' : 'Color Palette'}</label>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {(['neon-teal', 'sunset', 'cyberpunk', 'monochrome'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTheme(t)}
                      className={`p-2 rounded-xl border text-center font-medium transition-all ${
                        theme === t
                          ? 'bg-teal-500/20 border-teal-500 text-teal-300'
                          : 'bg-zinc-800 border-zinc-700 text-zinc-300 hover:border-zinc-600'
                      }`}
                    >
                      {t === 'neon-teal'
                        ? 'Neon Teal'
                        : t === 'sunset'
                        ? 'Sunset Rose'
                        : t === 'cyberpunk'
                        ? 'Cyber Yellow'
                        : 'Monochrome'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Canvas Aspect Ratio & Artwork */}
            <div className="p-5 rounded-2xl bg-zinc-900/70 border border-zinc-800 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-teal-400" />
                <span>{lang === 'es' ? 'Lienzo y Fondo' : 'Canvas & Background'}</span>
              </h3>

              <div className="space-y-2">
                <label className="block text-xs text-zinc-400">{lang === 'es' ? 'Formato de Vídeo' : 'Aspect Ratio'}</label>
                <div className="grid grid-cols-2 gap-2">
                  {(['16:9', '1:1'] as const).map((ratio) => (
                    <button
                      key={ratio}
                      type="button"
                      onClick={() => setAspectRatio(ratio)}
                      className={`py-2 px-3 text-xs font-semibold rounded-xl border transition-all ${
                        aspectRatio === ratio
                          ? 'bg-teal-500/20 border-teal-500 text-teal-300'
                          : 'bg-zinc-800 border-zinc-700 text-zinc-300 hover:border-zinc-600'
                      }`}
                    >
                      {ratio === '16:9' ? '16:9 (YouTube)' : '1:1 (Instagram)'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs text-zinc-400">{lang === 'es' ? 'Portada o Foto de Fondo' : 'Cover / Artwork'}</label>
                <label className="flex items-center justify-center gap-2 p-3 rounded-xl bg-zinc-800 border border-dashed border-zinc-600 text-zinc-300 hover:text-white cursor-pointer text-xs transition-all">
                  <ImageIcon className="w-4 h-4 text-teal-400" />
                  <span>{bgImageUrl ? (lang === 'es' ? 'Cambiar Foto' : 'Replace Image') : (lang === 'es' ? 'Subir Foto de Fondo' : 'Upload Cover Photo')}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleBgImageUpload}
                  />
                </label>
              </div>
            </div>

            {/* Typography Overlays */}
            <div className="p-5 rounded-2xl bg-zinc-900/70 border border-zinc-800 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                <Music className="w-4 h-4 text-teal-400" />
                <span>{lang === 'es' ? 'Información del Tema' : 'Track Information'}</span>
              </h3>

              <div className="space-y-1.5">
                <label className="block text-xs text-zinc-400">{lang === 'es' ? 'Título de la Canción' : 'Track Title'}</label>
                <input
                  type="text"
                  value={trackTitle}
                  onChange={(e) => setTrackTitle(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-zinc-800 border border-zinc-700 text-sm text-white focus:outline-none focus:border-teal-400"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs text-zinc-400">{lang === 'es' ? 'Artista / Canal' : 'Artist / Channel'}</label>
                <input
                  type="text"
                  value={artistName}
                  onChange={(e) => setArtistName(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-zinc-800 border border-zinc-700 text-sm text-white focus:outline-none focus:border-teal-400"
                />
              </div>
            </div>
          </div>

          {/* Action Bar */}
          <div className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={handleReset}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold transition-all"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{lang === 'es' ? 'Cambiar Audio' : 'Change Audio'}</span>
            </button>

            <button
              type="button"
              onClick={handleExportVideo}
              className="flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-xl transition-all"
            >
              <Video className="w-5 h-5" />
              <span>{lang === 'es' ? 'Generar y Exportar Vídeo' : 'Render & Export Video'}</span>
            </button>
          </div>

          {/* Video Result panel */}
          {videoResult && (
            <ExportPanel
              resultBlob={videoResult.blob}
              fileName={videoResult.fileName}
              fileType="video"
              onReset={handleReset}
              suggestedTools={['video-cutter', 'video-converter', 'video-compressor']}
            />
          )}
        </div>
      )}
    </div>
  );
}
