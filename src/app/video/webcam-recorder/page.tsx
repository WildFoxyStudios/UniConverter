'use client';

import { useI18n } from '@/lib/i18n/context';
import React, { useState, useRef, useEffect } from 'react';
import { Camera, Square, Play, Pause, Download, RotateCcw, ShieldCheck, Mic } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { formatTime } from '@/lib/audio/audio-engine';
import { notifyFailure } from '@/lib/ui/notify';

export default function WebcamRecorderPage() {
  const { lang } = useI18n();
  const L = (es: string, en: string) => (lang === 'es' ? es : en);
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [recordedUrl, setRecordedUrl] = useState('');
  const [recordDuration, setRecordDuration] = useState(0);
  const [cameraActive, setCameraActive] = useState(false);

  const videoPreviewRef = useRef<HTMLVideoElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      stopCamera();
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 1280, height: 720 },
        audio: true,
      });
      streamRef.current = stream;
      if (videoPreviewRef.current) {
        videoPreviewRef.current.srcObject = stream;
        videoPreviewRef.current.play();
      }
      setCameraActive(true);
    } catch (err: unknown) {
      notifyFailure('No se pudo acceder a la cámara.', 'Could not access the camera.', err);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const startRecording = () => {
    if (!streamRef.current) return;
    const chunks: Blob[] = [];
    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm';
    const recorder = new MediaRecorder(streamRef.current, { mimeType: mime });

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: mime });
      setRecordedUrl(URL.createObjectURL(blob));
      setIsRecording(false);
      setIsPaused(false);
      if (timerRef.current) clearInterval(timerRef.current);
      stopCamera();
    };

    recorder.start(200);
    mediaRecorderRef.current = recorder;
    setIsRecording(true);
    setIsPaused(false);
    setRecordDuration(0);

    timerRef.current = setInterval(() => {
      setRecordDuration((d) => d + 1);
    }, 1000);
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title="Grabador de Cámara Web"
        description="Graba videos directamente desde tu cámara web y micrófono en alta resolución."
        category="video"
        categoryName="Herramientas de Video"
        currentToolId="video-webcam-recorder"
      />

      <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-zinc-800 shadow-2xl">
        {recordedUrl ? (
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-zinc-800 mb-6">
              <h3 className="font-bold text-white">{L('Grabación de cámara completada', 'Recording finished')}</h3>
              <button
                onClick={() => {
                  setRecordedUrl('');
                  startCamera();
                }}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white bg-zinc-900 border border-zinc-800 flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {L('Grabar Otra Vez', 'Record again')}
              </button>
            </div>

            <div className="rounded-2xl overflow-hidden bg-black max-h-[440px] flex items-center justify-center mb-6">
              <video src={recordedUrl} controls className="max-h-[440px] w-auto mx-auto rounded-xl" />
            </div>

            <a
              href={recordedUrl}
              download={`camara_${Date.now()}.webm`}
              className="w-full py-4 px-6 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-lg flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-5 h-5" />
              {L('Descargar Video de Cámara Web', 'Download video')}
            </a>
          </div>
        ) : (
          <div className="flex flex-col items-center text-center">
            {cameraActive ? (
              <div className="w-full rounded-2xl overflow-hidden bg-black max-h-[440px] relative mb-6 border border-zinc-800">
                <video ref={videoPreviewRef} muted playsInline className="w-full max-h-[440px] object-cover mx-auto -scale-x-100" />
                {isRecording && (
                  <div className="absolute top-4 left-4 flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/70 backdrop-blur-md border border-red-500/40 text-xs font-mono text-white">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
                    <span>REC • {formatTime(recordDuration)}</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="py-12 px-6 max-w-lg mx-auto flex flex-col items-center">
                <div className="w-20 h-20 rounded-3xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400 mb-6">
                  <Camera className="w-10 h-10" />
                </div>
                <h2 className="text-2xl font-bold text-white mb-2">{L('Activar Cámara Web', 'Turn on webcam')}</h2>
                <p className="text-sm text-zinc-400 mb-8">
                  {L('Permite el acceso a la cámara y micrófono de tu equipo para comenzar a grabar.', 'Allow access to your camera and microphone to start recording.')}
                </p>
                <button
                  onClick={startCamera}
                  className="px-8 py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-lg transition-all cursor-pointer"
                >
                  {L('Activar Cámara Web', 'Turn on webcam')}
                </button>
              </div>
            )}

            {cameraActive && (
              <div className="flex items-center gap-4">
                {!isRecording ? (
                  <button
                    onClick={startRecording}
                    className="px-8 py-4 rounded-2xl bg-red-600 hover:bg-red-500 text-white font-bold text-base shadow-xl flex items-center gap-3 cursor-pointer"
                  >
                    <span className="w-3.5 h-3.5 rounded-full bg-white animate-pulse" />
                    {L('Iniciar Grabación', 'Start recording')}
                  </button>
                ) : (
                  <button
                    onClick={stopRecording}
                    className="px-6 py-3 rounded-2xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs shadow-lg flex items-center gap-2 cursor-pointer"
                  >
                    <Square className="w-4 h-4 fill-white" />
                    {L('Detener y Guardar', 'Stop and save')}
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
