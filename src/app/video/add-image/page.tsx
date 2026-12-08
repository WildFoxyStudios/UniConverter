'use client';

import React, { useState, useRef } from 'react';
import { Image as ImageIcon, Play, Pause, RotateCcw, Sliders, Check } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { processVideo } from '@/lib/video/video-engine';
import { useI18n } from '@/lib/i18n/context';
import { notifyFailure } from '@/lib/ui/notify';

export default function AddImageToVideoPage() {
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string>('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState<string>('');

  const [position, setPosition] = useState<'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'center'>('top-right');
  const [imageScale, setImageScale] = useState<number>(0.2); // 20% of video width
  const [opacity, setOpacity] = useState<number>(0.9);

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const { lang } = useI18n();

  const videoRef = useRef<HTMLVideoElement>(null);

  const handleVideoSelect = (file: File) => {
    setVideoFile(file);
    setVideoUrl(URL.createObjectURL(file));
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) {
      setImageFile(f);
      setImageUrl(URL.createObjectURL(f));
    }
  };

  const handleTogglePlay = () => {
    if (!videoRef.current) return;
    if (isPlaying) videoRef.current.pause();
    else videoRef.current.play();
    setIsPlaying(!isPlaying);
  };

  const handleExport = async () => {
    if (!videoFile || !imageFile || !imageUrl) return;
    setIsProcessing(true);
    setProgress(5);

    try {
      const img = new Image();
      img.src = imageUrl;
      await new Promise((res, rej) => {
        img.onload = res;
        img.onerror = rej;
      });

      // Calculate normalized x, y, width, height based on position
      const w = imageScale;
      // Maintain image aspect ratio relative to video
      const imgAspect = img.naturalWidth / (img.naturalHeight || 1);
      const h = imageScale / (imgAspect || 1);

      let x = 0.05;
      let y = 0.05;

      if (position === 'top-right') {
        x = 0.95 - w;
        y = 0.05;
      } else if (position === 'bottom-left') {
        x = 0.05;
        y = 0.95 - h;
      } else if (position === 'bottom-right') {
        x = 0.95 - w;
        y = 0.95 - h;
      } else if (position === 'center') {
        x = 0.5 - w / 2;
        y = 0.5 - h / 2;
      }

      const blob = await processVideo(videoFile, {
        imageOverlay: {
          image: img,
          x,
          y,
          width: w,
          height: h,
          opacity,
        },
        onProgress: (p) => setProgress(p),
      });

      setResultBlob(blob);
    } catch (err: unknown) {
      notifyFailure('No se pudo añadir la imagen al video.', 'Could not add the image to the video.', err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    setVideoFile(null);
    setVideoUrl('');
    setImageFile(null);
    setImageUrl('');
    setResultBlob(null);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title={lang === 'es' ? 'Agregar Imagen a Video' : 'Add Image to Video'}
        description={
          lang === 'es'
            ? 'Superpón marcas de agua, logotipos o stickers en tu video con posición y opacidad personalizadas.'
            : 'Overlay your watermark, logo, or stickers on your video with custom position and opacity.'
        }
        category="video"
        categoryName={lang === 'es' ? 'Herramientas de Video' : 'Video Tools'}
        currentToolId="video-add-image"
      />

      {!videoFile ? (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            acceptedExtensions="video/*,.mp4,.webm,.mov"
            onFileSelected={handleVideoSelect}
            title={lang === 'es' ? 'Arrastra el video para agregar imagen' : 'Drop video to overlay image'}
            icon="video"
          />
        </div>
      ) : resultBlob ? (
        <ExportPanel
          resultBlob={resultBlob}
          fileName="watermarked-video.webm"
          fileType="video"
          originalSize={videoFile.size}
          onReset={handleReset}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            <div className="relative rounded-2xl overflow-hidden bg-black aspect-video flex items-center justify-center border border-zinc-800">
              <video
                ref={videoRef}
                src={videoUrl}
                className="w-full h-full object-contain"
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
              />

              {imageUrl && (
                <div
                  className={`absolute pointer-events-none p-2 transition-all ${
                    position === 'top-left'
                      ? 'top-4 left-4'
                      : position === 'top-right'
                      ? 'top-4 right-4'
                      : position === 'bottom-left'
                      ? 'bottom-4 left-4'
                      : position === 'bottom-right'
                      ? 'bottom-4 right-4'
                      : 'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2'
                  }`}
                  style={{ opacity }}
                >
                  <img
                    src={imageUrl}
                    alt="Overlay preview"
                    className="max-h-24 max-w-32 object-contain filter drop-shadow-lg"
                  />
                </div>
              )}
            </div>

            <div className="flex items-center justify-center gap-4 bg-zinc-900/60 p-4 rounded-xl border border-zinc-800">
              <button
                onClick={handleTogglePlay}
                className="p-3 bg-purple-600 hover:bg-purple-500 text-white rounded-full transition shadow-lg"
              >
                {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
              </button>
            </div>
          </div>

          <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-6 space-y-6">
            <div className="space-y-3">
              <label className="text-sm font-semibold text-zinc-200 flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-purple-400" />
                <span>Select Overlay Image (PNG/JPG)</span>
              </label>
              <label className="block w-full py-3 px-4 bg-zinc-800/80 hover:bg-zinc-700/80 border border-dashed border-zinc-600 rounded-xl text-center text-sm font-medium text-zinc-300 cursor-pointer transition">
                <span>{imageFile ? imageFile.name : 'Choose Logo / Sticker'}</span>
                <input type="file" accept="image/*" className="hidden" onChange={handleImageSelect} />
              </label>
            </div>

            {imageUrl && (
              <>
                <div className="space-y-3">
                  <label className="text-sm font-semibold text-zinc-200">Position</label>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {(['top-left', 'top-right', 'bottom-left', 'bottom-right', 'center'] as const).map((pos) => (
                      <button
                        key={pos}
                        onClick={() => setPosition(pos)}
                        className={`p-2 rounded-lg border capitalize transition ${
                          position === pos
                            ? 'bg-purple-600/20 border-purple-500 text-purple-300 font-semibold'
                            : 'bg-zinc-800/60 border-zinc-700 text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        {pos.replace('-', ' ')}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-xs text-zinc-400">
                    <span>Overlay Size</span>
                    <span>{Math.round(imageScale * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0.05"
                    max="0.6"
                    step="0.05"
                    value={imageScale}
                    onChange={(e) => setImageScale(parseFloat(e.target.value))}
                    className="w-full accent-purple-500"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-xs text-zinc-400">
                    <span>Opacity</span>
                    <span>{Math.round(opacity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0.1"
                    max="1"
                    step="0.05"
                    value={opacity}
                    onChange={(e) => setOpacity(parseFloat(e.target.value))}
                    className="w-full accent-purple-500"
                  />
                </div>
              </>
            )}

            <button
              onClick={handleExport}
              disabled={!imageFile || isProcessing}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-medium rounded-xl shadow-lg transition"
            >
              Export Video with Image
            </button>
          </div>
        </div>
      )}

      <ProcessingOverlay
        isProcessing={isProcessing}
        progress={progress}
        statusText={lang === 'es' ? 'Superponiendo imagen al video...' : 'Baking image overlay into video...'}
      />
    </div>
  );
}
