'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  FileText,
  Play,
  Pause,
  Plus,
  Trash2,
  Download,
  Upload,
  Clock,
  Type,
  Video as VideoIcon,
  Sparkles,
} from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { useI18n } from '@/lib/i18n/context';
import {
  SubtitleCue,
  SubtitleStyle,
  DEFAULT_SUBTITLE_STYLE,
  formatTimestamp,
  parseTimestamp,
  parseSrt,
  parseVtt,
  generateSrt,
  generateVtt,
  getActiveCue,
  renderSubtitleOnCanvas,
} from '@/lib/video/subtitles-engine';

export default function SubtitlesStudioPage() {
  const { lang } = useI18n();

  // Video states
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  // Subtitle cues & styling
  const [cues, setCues] = useState<SubtitleCue[]>([
    { id: '1', startTime: 0, endTime: 3.5, text: lang === 'es' ? '¡Bienvenido a UniConverter!' : 'Welcome to UniConverter!' },
    { id: '2', startTime: 3.8, endTime: 7.0, text: lang === 'es' ? 'Edita subtítulos con precisión y 100% privado.' : 'Edit subtitles with precision, 100% client-side.' },
  ]);
  const [style, setStyle] = useState<SubtitleStyle>(DEFAULT_SUBTITLE_STYLE);

  // Processing & Export
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [processingProgress, setProcessingProgress] = useState<number>(0);
  const [burnInResult, setBurnInResult] = useState<{ blob: Blob; fileName: string; size: number } | null>(null);

  // Refs
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeCue = getActiveCue(cues, currentTime);

  const handleVideoSelect = (file: File) => {
    setVideoFile(file);
    const url = URL.createObjectURL(file);
    setVideoUrl(url);
    setBurnInResult(null);
  };

  const handleSubtitleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (!content) return;
      if (file.name.endsWith('.vtt')) {
        const parsed = parseVtt(content);
        if (parsed.length) setCues(parsed);
      } else {
        const parsed = parseSrt(content);
        if (parsed.length) setCues(parsed);
      }
    };
    reader.readAsText(file);
  };

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
    } else {
      videoRef.current.play();
    }
  };

  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    setCurrentTime(videoRef.current.currentTime);
  };

  const handleLoadedMetadata = () => {
    if (!videoRef.current) return;
    setDuration(videoRef.current.duration || 0);
  };

  const jumpToTime = (time: number) => {
    if (!videoRef.current) return;
    videoRef.current.currentTime = time;
    setCurrentTime(time);
  };

  const addCue = () => {
    const start = Math.floor(currentTime * 10) / 10;
    const end = Math.min(start + 3, duration || start + 3);
    const newCue: SubtitleCue = {
      id: `cue-${Date.now()}`,
      startTime: start,
      endTime: end,
      text: lang === 'es' ? 'Nuevo subtítulo...' : 'New subtitle...',
    };
    setCues((prev) => [...prev, newCue].sort((a, b) => a.startTime - b.startTime));
  };

  const updateCue = (id: string, updates: Partial<SubtitleCue>) => {
    setCues((prev) =>
      prev.map((cue) => (cue.id === id ? { ...cue, ...updates } : cue))
    );
  };

  const deleteCue = (id: string) => {
    setCues((prev) => prev.filter((cue) => cue.id !== id));
  };

  const downloadSrt = () => {
    const content = generateSrt(cues);
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${videoFile ? videoFile.name.replace(/\.[^/.]+$/, '') : 'subtitles'}.srt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadVtt = () => {
    const content = generateVtt(cues);
    const blob = new Blob([content], { type: 'text/vtt;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${videoFile ? videoFile.name.replace(/\.[^/.]+$/, '') : 'subtitles'}.vtt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Video burn-in render using Canvas and MediaRecorder
  const burnInSubtitles = async () => {
    if (!videoRef.current || !videoFile) return;
    const video = videoRef.current;

    setIsProcessing(true);
    setProcessingProgress(0);

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setIsProcessing(false);
      return;
    }

    const stream = canvas.captureStream(30);
    // Try capturing audio from video element if possible
    let combinedStream: MediaStream = stream;
    try {
      const audioCtx = new AudioContext();
      const source = audioCtx.createMediaElementSource(video);
      const dest = audioCtx.createMediaStreamDestination();
      source.connect(dest);
      source.connect(audioCtx.destination);
      const audioTrack = dest.stream.getAudioTracks()[0];
      if (audioTrack) {
        combinedStream = new MediaStream([...stream.getVideoTracks(), audioTrack]);
      }
    } catch {
      // Audio capture fallback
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
      setBurnInResult({
        blob,
        fileName: `${videoFile.name.replace(/\.[^/.]+$/, '')}_subtitled.${ext}`,
        size: blob.size,
      });
      setIsProcessing(false);
    };

    recorder.start(100);
    video.currentTime = 0;
    await video.play();

    const drawFrame = () => {
      if (!isProcessing && recorder.state === 'inactive') return;
      if (video.ended || video.currentTime >= video.duration) {
        recorder.stop();
        video.pause();
        return;
      }

      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const active = getActiveCue(cues, video.currentTime);
      if (active) {
        renderSubtitleOnCanvas(ctx, canvas.width, canvas.height, active.text, style);
      }

      const progress = Math.min(100, Math.round((video.currentTime / video.duration) * 100));
      setProcessingProgress(progress);

      requestAnimationFrame(drawFrame);
    };

    requestAnimationFrame(drawFrame);
  };

  const handleReset = () => {
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    setVideoFile(null);
    setVideoUrl(null);
    setBurnInResult(null);
    setIsPlaying(false);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <ToolHeader
        title={lang === 'es' ? 'Editor y Quemador de Subtítulos' : 'Video Subtitles Studio'}
        description={
          lang === 'es'
            ? 'Crea, sincroniza y descarga subtítulos en SRT y VTT, o quémalos directamente en tu vídeo en el navegador.'
            : 'Create, sync, and export SRT/VTT subtitle files, or burn them permanently into your video directly in your browser.'
        }
        category="video"
        categoryName={lang === 'es' ? 'Herramientas de Video' : 'Video Tools'}
        currentToolId="video-subtitles"
      />

      <ProcessingOverlay
        isProcessing={isProcessing}
        progress={processingProgress}
        statusText={
          lang === 'es'
            ? `Grabando vídeo con subtítulos (${processingProgress}%)...`
            : `Burning subtitles into video (${processingProgress}%)...`
        }
      />

      {!videoUrl ? (
        <SmartDropzone
          acceptedFormats={['video/*', '.mp4', '.webm', '.mov']}
          onFileSelect={handleVideoSelect}
          title={lang === 'es' ? 'Arrastra un vídeo aquí' : 'Drop a video here'}
          subtitle={
            lang === 'es'
              ? 'Soporta MP4, WebM, MOV. Cero subidas a servidores.'
              : 'Supports MP4, WebM, MOV. 100% private in browser.'
          }
          icon="video"
        />
      ) : (
        <div className="space-y-6">
          {/* Video Preview with Live Subtitle Overlay */}
          <div className="relative aspect-video max-h-[55vh] mx-auto bg-black rounded-3xl overflow-hidden border border-zinc-700/80 shadow-2xl flex items-center justify-center">
            <video
              ref={videoRef}
              src={videoUrl}
              className="w-full h-full object-contain"
              onTimeUpdate={handleTimeUpdate}
              onLoadedMetadata={handleLoadedMetadata}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onClick={togglePlay}
            />

            {/* Live Subtitle Overlay */}
            {activeCue && (
              <div
                className={`absolute inset-x-4 pointer-events-none flex justify-center text-center ${
                  style.position === 'top'
                    ? 'top-8'
                    : style.position === 'middle'
                    ? 'top-1/2 -translate-y-1/2'
                    : 'bottom-8'
                }`}
              >
                <span
                  style={{
                    fontSize: `${style.fontSize}px`,
                    color: style.fontColor,
                    backgroundColor: style.backgroundColor,
                    fontWeight: style.fontWeight,
                  }}
                  className="px-4 py-1.5 rounded-xl shadow-xl max-w-[85%] whitespace-pre-line leading-relaxed backdrop-blur-xs"
                >
                  {activeCue.text}
                </span>
              </div>
            )}
          </div>

          {/* Media Player Controls */}
          <div className="p-4 rounded-2xl bg-zinc-900/80 border border-zinc-800 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={togglePlay}
                className="w-10 h-10 rounded-xl bg-teal-500 hover:bg-teal-400 text-zinc-950 flex items-center justify-center font-bold shadow-lg transition-all"
              >
                {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
              </button>

              <div className="text-xs font-mono text-zinc-300">
                <span className="text-teal-400 font-bold">{formatTimestamp(currentTime, 'srt')}</span>
                <span className="text-zinc-600"> / </span>
                <span>{formatTimestamp(duration, 'srt')}</span>
              </div>
            </div>

            {/* Time Seek Slider */}
            <input
              type="range"
              min={0}
              max={duration || 100}
              step={0.05}
              value={currentTime}
              onChange={(e) => jumpToTime(parseFloat(e.target.value))}
              className="flex-1 min-w-[200px] h-2 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-teal-400"
            />

            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-zinc-300 bg-zinc-800 hover:bg-zinc-700 rounded-xl cursor-pointer transition-all border border-zinc-700/60">
                <Upload className="w-3.5 h-3.5 text-teal-400" />
                <span>{lang === 'es' ? 'Cargar SRT/VTT' : 'Import SRT/VTT'}</span>
                <input
                  type="file"
                  accept=".srt,.vtt,text/plain"
                  className="hidden"
                  onChange={handleSubtitleFileUpload}
                />
              </label>

              <button
                type="button"
                onClick={addCue}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-zinc-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-all shadow-md"
              >
                <Plus className="w-4 h-4" />
                <span>{lang === 'es' ? 'Añadir Aquí' : 'Add at Marker'}</span>
              </button>
            </div>
          </div>

          {/* Subtitle Styling Toolbar */}
          <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
              <Type className="w-4 h-4 text-teal-400" />
              <span>{lang === 'es' ? 'Estilo de Subtítulos' : 'Subtitle Appearance'}</span>
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
              <div>
                <label className="block text-zinc-400 mb-1">
                  {lang === 'es' ? 'Tamaño de Fuente' : 'Font Size'} ({style.fontSize}px)
                </label>
                <input
                  type="range"
                  min={14}
                  max={42}
                  value={style.fontSize}
                  onChange={(e) => setStyle({ ...style, fontSize: parseInt(e.target.value) })}
                  className="w-full accent-teal-400"
                />
              </div>

              <div>
                <label className="block text-zinc-400 mb-1">{lang === 'es' ? 'Posición' : 'Position'}</label>
                <select
                  value={style.position}
                  onChange={(e) => setStyle({ ...style, position: e.target.value as any })}
                  className="w-full p-2 bg-zinc-800 border border-zinc-700 rounded-xl text-zinc-200"
                >
                  <option value="bottom">{lang === 'es' ? 'Inferior (Abajo)' : 'Bottom'}</option>
                  <option value="middle">{lang === 'es' ? 'Centro' : 'Middle'}</option>
                  <option value="top">{lang === 'es' ? 'Superior (Arriba)' : 'Top'}</option>
                </select>
              </div>

              <div>
                <label className="block text-zinc-400 mb-1">{lang === 'es' ? 'Color de Texto' : 'Text Color'}</label>
                <input
                  type="color"
                  value={style.fontColor}
                  onChange={(e) => setStyle({ ...style, fontColor: e.target.value })}
                  className="w-full h-9 rounded-xl bg-zinc-800 border border-zinc-700 cursor-pointer p-1"
                />
              </div>

              <div>
                <label className="block text-zinc-400 mb-1">{lang === 'es' ? 'Fondo' : 'Background'}</label>
                <select
                  value={style.backgroundColor}
                  onChange={(e) => setStyle({ ...style, backgroundColor: e.target.value })}
                  className="w-full p-2 bg-zinc-800 border border-zinc-700 rounded-xl text-zinc-200"
                >
                  <option value="rgba(0, 0, 0, 0.75)">{lang === 'es' ? 'Negro Translúcido' : 'Translucent Black'}</option>
                  <option value="rgba(0, 0, 0, 1)">{lang === 'es' ? 'Negro Sólido' : 'Solid Black'}</option>
                  <option value="transparent">{lang === 'es' ? 'Sin Fondo' : 'None / Transparent'}</option>
                </select>
              </div>
            </div>
          </div>

          {/* Subtitle Cue List / Editor */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold text-zinc-400">
              <span className="flex items-center gap-1.5 text-zinc-300">
                <FileText className="w-4 h-4 text-teal-400" />
                <span>{lang === 'es' ? 'Línea de Tiempo de Subtítulos' : 'Subtitle Cue List'} ({cues.length})</span>
              </span>
            </div>

            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {cues.map((cue, index) => {
                const isActive = activeCue?.id === cue.id;
                return (
                  <div
                    key={cue.id}
                    className={`p-3 rounded-2xl border transition-all flex flex-col md:flex-row items-start md:items-center gap-3 ${
                      isActive
                        ? 'bg-teal-950/40 border-teal-500/80 shadow-md shadow-teal-500/10'
                        : 'bg-zinc-900/60 border-zinc-800 hover:border-zinc-700'
                    }`}
                  >
                    <span className="text-xs font-mono font-bold text-zinc-500 w-6">#{index + 1}</span>

                    {/* Time controls */}
                    <div className="flex items-center gap-2 text-xs font-mono">
                      <input
                        type="text"
                        value={formatTimestamp(cue.startTime, 'srt')}
                        onChange={(e) => updateCue(cue.id, { startTime: parseTimestamp(e.target.value) })}
                        className="w-24 p-1.5 rounded-lg bg-zinc-800 border border-zinc-700 text-teal-300 text-center text-xs"
                      />
                      <span className="text-zinc-500">→</span>
                      <input
                        type="text"
                        value={formatTimestamp(cue.endTime, 'srt')}
                        onChange={(e) => updateCue(cue.id, { endTime: parseTimestamp(e.target.value) })}
                        className="w-24 p-1.5 rounded-lg bg-zinc-800 border border-zinc-700 text-teal-300 text-center text-xs"
                      />
                    </div>

                    {/* Text input */}
                    <textarea
                      rows={1}
                      value={cue.text}
                      onChange={(e) => updateCue(cue.id, { text: e.target.value })}
                      className="flex-1 w-full md:w-auto p-2 rounded-xl bg-zinc-800/80 border border-zinc-700/80 text-sm text-zinc-100 focus:outline-none focus:border-teal-400"
                    />

                    {/* Action buttons */}
                    <div className="flex items-center gap-1.5 self-end md:self-center">
                      <button
                        type="button"
                        onClick={() => jumpToTime(cue.startTime)}
                        title={lang === 'es' ? 'Ir al momento' : 'Seek to timestamp'}
                        className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition-colors"
                      >
                        <Clock className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteCue(cue.id)}
                        title={lang === 'es' ? 'Eliminar subtítulo' : 'Delete cue'}
                        className="p-2 rounded-xl bg-zinc-800 hover:bg-rose-500/20 text-rose-400 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Action Bar */}
          <div className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={downloadSrt}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-semibold text-xs border border-zinc-700/80 shadow transition-all"
              >
                <Download className="w-3.5 h-3.5 text-teal-400" />
                <span>{lang === 'es' ? 'Descargar .SRT' : 'Download .SRT'}</span>
              </button>

              <button
                type="button"
                onClick={downloadVtt}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-semibold text-xs border border-zinc-700/80 shadow transition-all"
              >
                <Download className="w-3.5 h-3.5 text-teal-400" />
                <span>{lang === 'es' ? 'Descargar .VTT' : 'Download .VTT'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={burnInSubtitles}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-zinc-950 font-bold text-xs shadow-lg shadow-teal-500/20 transition-all"
            >
              <Sparkles className="w-4 h-4" />
              <span>{lang === 'es' ? 'Quemar Subtítulos en Vídeo' : 'Burn Subtitles to Video'}</span>
            </button>
          </div>

          {/* Burn-in Export panel if created */}
          {burnInResult && (
            <ExportPanel
              resultBlob={burnInResult.blob}
              fileName={burnInResult.fileName}
              fileType="video"
              onReset={handleReset}
              suggestedTools={['video-cutter', 'video-converter', 'video-audio-remover']}
            />
          )}
        </div>
      )}
    </div>
  );
}
