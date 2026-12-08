'use client';

import React, { useState } from 'react';
import { Layers, Plus, Trash2, ArrowUp, ArrowDown, Film } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { mergeVideos } from '@/lib/video/video-engine';
import { formatFileSize } from '@/lib/audio/audio-engine';
import { useI18n } from '@/lib/i18n/context';
import { notifyFailure } from '@/lib/ui/notify';

export default function MergeVideosPage() {
  const [videoFiles, setVideoFiles] = useState<{ id: string; file: File; url: string; name: string; size: number }[]>([]);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const { lang } = useI18n();

  const handleAddFiles = (file: File) => {
    const newEntry = {
      id: Math.random().toString(36).substring(7),
      file,
      url: URL.createObjectURL(file),
      name: file.name,
      size: file.size,
    };
    setVideoFiles((prev) => [...prev, newEntry]);
  };

  const handleRemove = (index: number) => {
    setVideoFiles((prev) => {
      const copy = [...prev];
      URL.revokeObjectURL(copy[index].url);
      copy.splice(index, 1);
      return copy;
    });
  };

  const handleMove = (index: number, direction: 'up' | 'down') => {
    if (
      (direction === 'up' && index === 0) ||
      (direction === 'down' && index === videoFiles.length - 1)
    )
      return;
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    setVideoFiles((prev) => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[targetIdx];
      copy[targetIdx] = temp;
      return copy;
    });
  };

  const handleMerge = async () => {
    if (videoFiles.length < 2) return;
    setIsProcessing(true);
    setProgress(5);

    try {
      const mergedBlob = await mergeVideos(
        videoFiles.map((v) => v.file),
        (pct) => setProgress(pct)
      );
      setResultBlob(mergedBlob);
    } catch (err: unknown) {
      notifyFailure('No se pudieron unir los videos.', 'Could not merge the videos.', err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    videoFiles.forEach((v) => URL.revokeObjectURL(v.url));
    setVideoFiles([]);
    setResultBlob(null);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title={lang === 'es' ? 'Unir Videos' : 'Merge Videos'}
        description={
          lang === 'es'
            ? 'Combina múltiples clips de video en un solo archivo continuo en tu navegador.'
            : 'Combine multiple video clips into a single continuous video file in your browser.'
        }
        category="video"
        categoryName={lang === 'es' ? 'Herramientas de Video' : 'Video Tools'}
        currentToolId="video-merge"
      />

      {videoFiles.length === 0 ? (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            acceptedExtensions="video/*,.mp4,.webm,.mov"
            onFileSelected={handleAddFiles}
            title={lang === 'es' ? 'Arrastra videos aquí para unirlos' : 'Drop video clips here to merge'}
            icon="video"
          />
        </div>
      ) : resultBlob ? (
        <ExportPanel
          resultBlob={resultBlob}
          fileName="merged-video.webm"
          fileType="video"
          originalSize={videoFiles.reduce((acc, v) => acc + v.size, 0)}
          onReset={handleReset}
        />
      ) : (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <Film className="w-5 h-5 text-purple-400" />
              <span>Video Clips ({videoFiles.length})</span>
            </h2>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-sm font-medium rounded-xl cursor-pointer transition border border-zinc-700">
                <Plus className="w-4 h-4" />
                <span>Add More Clips</span>
                <input
                  type="file"
                  accept="video/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleAddFiles(f);
                  }}
                />
              </label>
              <button
                onClick={handleMerge}
                disabled={videoFiles.length < 2 || isProcessing}
                className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-medium rounded-xl shadow-lg transition cursor-pointer"
              >
                <Layers className="w-4 h-4" />
                <span>Merge {videoFiles.length} Videos</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {videoFiles.map((v, idx) => (
              <div
                key={v.id}
                className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-4 flex flex-col gap-3 relative group"
              >
                <div className="relative rounded-xl overflow-hidden bg-black aspect-video flex items-center justify-center">
                  <video src={v.url} className="w-full h-full object-cover" controls preload="metadata" />
                  <span className="absolute top-2 left-2 bg-black/70 backdrop-blur text-xs font-bold text-white px-2 py-0.5 rounded-md border border-white/10">
                    Clip #{idx + 1}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs text-zinc-400">
                  <span className="truncate max-w-[150px] text-zinc-200 font-medium">{v.name}</span>
                  <span>{formatFileSize(v.size)}</span>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-zinc-800/80">
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleMove(idx, 'up')}
                      disabled={idx === 0}
                      className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 disabled:opacity-30 text-zinc-300 transition"
                      title="Move left/up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleMove(idx, 'down')}
                      disabled={idx === videoFiles.length - 1}
                      className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 disabled:opacity-30 text-zinc-300 transition"
                      title="Move right/down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    onClick={() => handleRemove(idx)}
                    className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 transition"
                    title="Remove clip"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <ProcessingOverlay
        isProcessing={isProcessing}
        progress={progress}
        statusText={lang === 'es' ? 'Combinando videos de forma local...' : 'Merging videos locally...'}
      />
    </div>
  );
}
