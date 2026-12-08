'use client';

import { useI18n } from '@/lib/i18n/context';
import React, { useState, useRef, useEffect } from 'react';
import { MonitorPlay, Mic, MicOff, Camera, Square, Play, Pause, Download, RotateCcw, ShieldCheck, Sparkles } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { formatTime } from '@/lib/audio/audio-engine';
import { notifyFailure } from '@/lib/ui/notify';

export default function ScreenRecorderPage() {
  const { lang } = useI18n();
  const L = (es: string, en: string) => (lang === 'es' ? es : en);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recordedUrl, setRecordedUrl] = useState<string>('');
  const [recordDuration, setRecordDuration] = useState<number>(0);
  const [includeMic, setIncludeMic] = useState<boolean>(true);
  const [includeWebcam, setIncludeWebcam] = useState<boolean>(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const webcamStreamRef = useRef<MediaStream | null>(null);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const previewVideoRef = useRef<HTMLVideoElement>(null);
  const webcamVideoRef = useRef<HTMLVideoElement>(null);
  const pipCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pipAnimFrameRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      if (pipAnimFrameRef.current) cancelAnimationFrame(pipAnimFrameRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (webcamStreamRef.current) {
        webcamStreamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const startRecording = async () => {
    try {
      // 1. Get Screen stream
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: { displaySurface: 'monitor' },
        audio: true, // system audio
      });

      let webcamStream: MediaStream | null = null;
      if (includeWebcam) {
        try {
          webcamStream = await navigator.mediaDevices.getUserMedia({
            video: { width: 480, height: 360 },
          });
          webcamStreamRef.current = webcamStream;
          if (webcamVideoRef.current) {
            webcamVideoRef.current.srcObject = webcamStream;
            webcamVideoRef.current.play();
          }
        } catch {
          console.warn('Webcam permission denied or unavailable');
        }
      }

      let finalVideoStream = displayStream;

      // If PiP is active, composite via Canvas
      if (webcamStream) {
        const screenVideo = document.createElement('video');
        screenVideo.srcObject = displayStream;
        screenVideo.muted = true;
        await screenVideo.play();

        const camVideo = document.createElement('video');
        camVideo.srcObject = webcamStream;
        camVideo.muted = true;
        await camVideo.play();

        const canvas = document.createElement('canvas');
        canvas.width = screenVideo.videoWidth || 1920;
        canvas.height = screenVideo.videoHeight || 1080;
        const ctx = canvas.getContext('2d');
        pipCanvasRef.current = canvas;

        const drawPiP = () => {
          if (!ctx) return;
          ctx.drawImage(screenVideo, 0, 0, canvas.width, canvas.height);

          // Draw webcam in bottom right
          const camW = Math.round(canvas.width * 0.22);
          const camH = Math.round(camW * (3 / 4));
          const camX = canvas.width - camW - 40;
          const camY = canvas.height - camH - 40;

          ctx.save();
          // Draw rounded rectangle clip
          ctx.beginPath();
          ctx.roundRect(camX, camY, camW, camH, 20);
          ctx.clip();
          ctx.drawImage(camVideo, camX, camY, camW, camH);
          ctx.restore();

          // Border around webcam
          ctx.save();
          ctx.lineWidth = 4;
          ctx.strokeStyle = '#f2652e';
          ctx.beginPath();
          ctx.roundRect(camX, camY, camW, camH, 20);
          ctx.stroke();
          ctx.restore();

          pipAnimFrameRef.current = requestAnimationFrame(drawPiP);
        };
        drawPiP();

        finalVideoStream = canvas.captureStream(30);
      }

      let finalStream = finalVideoStream;

      // 2. If mic enabled, mix with microphone
      if (includeMic) {
        try {
          const micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          const audioCtx = new AudioContext();
          const dest = audioCtx.createMediaStreamDestination();

          if (displayStream.getAudioTracks().length > 0) {
            const displaySource = audioCtx.createMediaStreamSource(
              new MediaStream([displayStream.getAudioTracks()[0]])
            );
            displaySource.connect(dest);
          }

          const micSource = audioCtx.createMediaStreamSource(micStream);
          micSource.connect(dest);

          finalStream = new MediaStream([
            ...finalVideoStream.getVideoTracks(),
            ...dest.stream.getAudioTracks(),
          ]);
        } catch {
          // If mic permission denied, continue with screen audio only
        }
      }

      streamRef.current = finalStream;

      if (previewVideoRef.current) {
        previewVideoRef.current.srcObject = finalStream;
        previewVideoRef.current.play();
      }

      // Handle user stopping screen share from browser banner
      displayStream.getVideoTracks()[0].onended = () => {
        stopRecording();
      };

      const chunks: Blob[] = [];
      const mimeTypes = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'];
      const mime = mimeTypes.find((m) => MediaRecorder.isTypeSupported(m)) || 'video/webm';

      const recorder = new MediaRecorder(finalStream, { mimeType: mime });
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: mime });
        setRecordedBlob(blob);
        setRecordedUrl(URL.createObjectURL(blob));
        setIsRecording(false);
        setIsPaused(false);
        if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);

        // Stop all tracks
        finalStream.getTracks().forEach((track) => track.stop());
        if (previewVideoRef.current) {
          previewVideoRef.current.srcObject = null;
        }
      };

      recorder.start(250);
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      setIsPaused(false);
      setRecordDuration(0);

      timerIntervalRef.current = setInterval(() => {
        setRecordDuration((d) => d + 1);
      }, 1000);
    } catch (err: unknown) {
      notifyFailure('No se pudo iniciar la grabación.', 'Could not start recording.', err);
    }
  };

  const pauseResume = () => {
    if (!mediaRecorderRef.current) return;
    if (isPaused) {
      mediaRecorderRef.current.resume();
      setIsPaused(false);
      timerIntervalRef.current = setInterval(() => {
        setRecordDuration((d) => d + 1);
      }, 1000);
    } else {
      mediaRecorderRef.current.pause();
      setIsPaused(true);
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const downloadRecording = () => {
    if (!recordedUrl) return;
    const a = document.createElement('a');
    a.href = recordedUrl;
    a.download = `grabacion_pantalla_${Date.now()}.webm`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleReset = () => {
    setRecordedBlob(null);
    setRecordedUrl('');
    setRecordDuration(0);
    setIsRecording(false);
    setIsPaused(false);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title="Grabador de Pantalla en HD"
        description="Graba tu pantalla completa, ventanas o pestañas del navegador con audio interno y micrófono."
        category="video"
        categoryName="Herramientas de Video"
        currentToolId="video-screen-recorder"
      />

      <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-zinc-800 shadow-2xl">
        {recordedUrl ? (
          /* Result Preview */
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-zinc-800 mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
                  ✓
                </div>
                <div>
                  <h3 className="font-bold text-white">{L('Grabación finalizada', 'Recording finished')}</h3>
                  <p className="text-xs text-zinc-400">{L('Duración: ', 'Duration: ')}{formatTime(recordDuration)}</p>
                </div>
              </div>
              <button
                onClick={handleReset}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white bg-zinc-900 border border-zinc-800 flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {L('Nueva Grabación', 'New recording')}
              </button>
            </div>

            <div className="rounded-2xl overflow-hidden bg-black max-h-[440px] flex items-center justify-center mb-6">
              <video src={recordedUrl} controls className="max-h-[440px] w-auto mx-auto rounded-xl" />
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-4">
              <button
                onClick={downloadRecording}
                className="w-full sm:flex-1 py-4 px-6 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-lg flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-5 h-5" />
                {L('Descargar Grabación (WebM / MP4)', 'Download recording (WebM / MP4)')}
              </button>
            </div>
          </div>
        ) : (
          /* Live Recording Screen / Setup */
          <div className="flex flex-col items-center text-center">
            {/* Live stream preview if recording */}
            {isRecording ? (
              <div className="w-full rounded-2xl overflow-hidden bg-black max-h-[420px] relative mb-6 border border-red-500/40">
                <video ref={previewVideoRef} muted className="w-full max-h-[420px] object-contain mx-auto" />
                {/* Recording indicator HUD */}
                <div className="absolute top-4 left-4 flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/70 backdrop-blur-md border border-red-500/40 text-xs font-mono text-white">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
                  <span className="font-bold">{isPaused ? L('EN PAUSA', 'PAUSED') : L('GRABANDO', 'RECORDING')}</span>
                  <span className="text-zinc-400">|</span>
                  <span>{formatTime(recordDuration)}</span>
                </div>

                {/* Webcam PiP preview overlay */}
                {includeWebcam && (
                  <div className="absolute bottom-4 right-4 w-36 aspect-[4/3] rounded-2xl overflow-hidden border-2 border-indigo-500 shadow-2xl bg-black">
                    <video ref={webcamVideoRef} muted className="w-full h-full object-cover" />
                  </div>
                )}
              </div>
            ) : (
              <div className="py-12 px-6 max-w-lg mx-auto flex flex-col items-center">
                <div className="w-20 h-20 rounded-3xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400 mb-6 shadow-xl">
                  <MonitorPlay className="w-10 h-10" />
                </div>

                <h2 className="text-2xl font-bold text-white mb-2">{L('Comenzar Grabación de Pantalla', 'Record your screen')}</h2>
                <p className="text-sm text-zinc-400 mb-8">
                  {L('Elige la pantalla completa, ventana de app o pestaña de Chrome. Puedes incluir el sonido del sistema, micrófono y cámara web PiP.', 'Pick the whole screen, an app window or a browser tab. You can include system sound, your microphone and a webcam overlay.')}
                </p>

                {/* Microphone & Webcam Toggles */}
                <div className="flex flex-wrap items-center justify-center gap-3 p-2 bg-zinc-950/80 rounded-2xl border border-zinc-850 mb-8">
                  <button
                    onClick={() => setIncludeMic(!includeMic)}
                    className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                      includeMic
                        ? 'bg-purple-600 text-white shadow-md'
                        : 'text-zinc-500 bg-zinc-900 hover:text-zinc-300'
                    }`}
                  >
                    {includeMic ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                    <span>{includeMic ? L('Micrófono Activado', 'Microphone on') : L('Micrófono Silenciado', 'Microphone off')}</span>
                  </button>

                  <button
                    onClick={() => setIncludeWebcam(!includeWebcam)}
                    className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                      includeWebcam
                        ? 'bg-indigo-600 text-white shadow-md'
                        : 'text-zinc-500 bg-zinc-900 hover:text-zinc-300'
                    }`}
                  >
                    <Camera className="w-4 h-4" />
                    <span>{includeWebcam ? L('Cámara Web (PiP) Activada', 'Webcam overlay on') : L('Cámara Web Desactivada', 'Webcam off')}</span>
                  </button>
                </div>
              </div>
            )}

            {/* Recorder Controls */}
            <div className="flex items-center gap-4">
              {!isRecording ? (
                <button
                  onClick={startRecording}
                  className="px-8 py-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-base shadow-xl flex items-center gap-3 cursor-pointer transition-transform active:scale-95"
                >
                  <span className="w-3.5 h-3.5 rounded-full bg-white animate-pulse" />
                  {L('Iniciar Grabación', 'Start recording')}
                </button>
              ) : (
                <div className="flex items-center gap-3">
                  <button
                    onClick={pauseResume}
                    className="px-5 py-3 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-white font-semibold text-xs border border-zinc-700 flex items-center gap-2 cursor-pointer"
                  >
                    {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                    {isPaused ? L('Reanudar', 'Resume') : L('Pausar', 'Pause')}
                  </button>

                  <button
                    onClick={stopRecording}
                    className="px-6 py-3 rounded-2xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs shadow-lg flex items-center gap-2 cursor-pointer"
                  >
                    <Square className="w-4 h-4 fill-white" />
                    {L('Finalizar y Guardar', 'Stop and save')}
                  </button>
                </div>
              )}
            </div>

            <div className="mt-8 flex items-center gap-2 text-xs text-zinc-500">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>{L('La grabación nunca se transmite por internet. Procesamiento directo en tu memoria RAM y GPU.', 'The recording never leaves your device.')}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
