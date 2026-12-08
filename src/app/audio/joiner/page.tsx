'use client';

import { useI18n } from '@/lib/i18n/context';
import React, { useState, useRef } from 'react';
import { Layers, Plus, Trash2, ArrowUp, ArrowDown, Play, Pause, RotateCcw } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import {
  fileToAudioBuffer,
  joinAudioBuffers,
  audioBufferToWav,
  formatTime,
  formatFileSize,
} from '@/lib/audio/audio-engine';
import { notifyFailure, notifyHint } from '@/lib/ui/notify';

interface TrackItem {
  id: string;
  file: File;
  buffer: AudioBuffer;
}

export default function AudioJoinerPage() {
  const { lang } = useI18n();
  const L = (es: string, en: string) => (lang === 'es' ? es : en);
  const [tracks, setTracks] = useState<TrackItem[]>([]);
  const [crossfade, setCrossfade] = useState<number>(0.5); // seconds
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFilesAdded = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    setIsProcessing(true);
    setProgress(20);

    const newTracks: TrackItem[] = [...tracks];
    const incomingFiles = Array.from(e.target.files);

    for (let i = 0; i < incomingFiles.length; i++) {
      const f = incomingFiles[i];
      try {
        const buf = await fileToAudioBuffer(f);
        newTracks.push({
          id: Math.random().toString(36).substring(7),
          file: f,
          buffer: buf,
        });
      } catch {
        // ignore unreadable
      }
      setProgress(20 + Math.round(((i + 1) / incomingFiles.length) * 60));
    }

    setTracks(newTracks);
    setIsProcessing(false);
    setProgress(0);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const moveTrack = (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= tracks.length) return;
    const copy = [...tracks];
    const item = copy.splice(index, 1)[0];
    copy.splice(targetIdx, 0, item);
    setTracks(copy);
  };

  const removeTrack = (index: number) => {
    setTracks(tracks.filter((_, i) => i !== index));
  };

  const handleMerge = async () => {
    if (tracks.length < 2) {
      notifyHint('Añade al menos 2 audios para unirlos.', 'Add at least 2 audio files to join.');
      return;
    }
    setIsProcessing(true);
    setProgress(40);

    try {
      const buffers = tracks.map((t) => t.buffer);
      const joinedBuffer = joinAudioBuffers(buffers, crossfade);
      setProgress(80);
      const wav = audioBufferToWav(joinedBuffer);
      setProgress(100);
      setResultBlob(wav);
    } catch (err: unknown) {
      notifyFailure('No se pudieron unir los audios.', 'Could not join the audio files.', err);
    } finally {
      setIsProcessing(false);
    }
  };

  const totalDuration = tracks.reduce((acc, t) => acc + t.buffer.duration, 0);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title="Unir Múltiples Audios"
        description="Combina dos o más canciones o notas de voz en un solo archivo con fundido cruzado (crossfade)."
        category="audio"
        categoryName="Herramientas de Audio"
        currentToolId="audio-joiner"
      />

      <ProcessingOverlay
        isProcessing={isProcessing}
        progress={progress}
        statusText={L('Combinando pistas y aplicando fundidos...', 'Joining tracks and applying crossfades...')}
      />

      {resultBlob ? (
        <ExportPanel
          resultBlob={resultBlob}
          fileName="audios_unidos.wav"
          fileType="audio"
          originalSize={tracks.reduce((acc, t) => acc + t.file.size, 0)}
          onReset={() => {
            setTracks([]);
            setResultBlob(null);
          }}
          suggestedTools={['audio-cutter', 'audio-equalizer', 'audio-volume']}
        />
      ) : (
        <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-zinc-800 shadow-2xl space-y-6">
          <input
            type="file"
            multiple
            ref={fileInputRef}
            onChange={handleFilesAdded}
            accept="audio/*,.mp3,.wav,.ogg,.aac,.flac,.m4a"
            className="hidden"
          />

          {/* Add Tracks Area */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-4 border-b border-zinc-800">
            <div>
              <h3 className="font-bold text-white text-base">{L(`Pistas de Audio (${tracks.length})`, `Audio tracks (${tracks.length})`)}</h3>
              <p className="text-xs text-zinc-400">
                {L('Duración combinada aproximada: ', 'Approximate total length: ')}<span className="font-mono text-amber-400 font-bold">{formatTime(totalDuration)}</span>
              </p>
            </div>

            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs flex items-center gap-2 cursor-pointer shadow-md"
            >
              <Plus className="w-4 h-4" />
              {L('Añadir Audios', 'Add audio')}
            </button>
          </div>

          {/* Track List */}
          {tracks.length === 0 ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="py-16 border-2 border-dashed border-zinc-800 hover:border-amber-500/50 rounded-2xl flex flex-col items-center justify-center cursor-pointer transition-colors"
            >
              <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mb-3">
                <Layers className="w-6 h-6" />
              </div>
              <p className="font-bold text-white text-sm mb-1">{L('Arrastra o haz clic para añadir archivos de audio', 'Drop or click to add audio files')}</p>
              <p className="text-xs text-zinc-500">{L('Agrega 2 o más pistas para combinarlas en una sola', 'Add two or more tracks to join them into one')}</p>
            </div>
          ) : (
            <div className="space-y-2">
              {tracks.map((t, idx) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between p-3.5 rounded-xl bg-zinc-900/80 border border-zinc-800 hover:border-zinc-700 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-lg bg-zinc-800 text-zinc-400 text-xs font-mono font-bold flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <div>
                      <h4 className="text-sm font-semibold text-zinc-200 truncate max-w-xs sm:max-w-md">
                        {t.file.name}
                      </h4>
                      <p className="text-xs text-zinc-400 font-mono">
                        {formatTime(t.buffer.duration)} • {formatFileSize(t.file.size)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => moveTrack(idx, 'up')}
                      disabled={idx === 0}
                      className="p-1.5 rounded-lg text-zinc-400 hover:text-white disabled:opacity-20 transition-colors"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => moveTrack(idx, 'down')}
                      disabled={idx === tracks.length - 1}
                      className="p-1.5 rounded-lg text-zinc-400 hover:text-white disabled:opacity-20 transition-colors"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => removeTrack(idx)}
                      className="p-1.5 rounded-lg text-red-400 hover:text-red-300 transition-colors ml-2"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Crossfade Duration Slider */}
          {tracks.length > 0 && (
            <div className="p-4 bg-zinc-950/80 rounded-2xl border border-zinc-850">
              <div className="flex justify-between items-center text-xs mb-1">
                <span className="text-zinc-400">{L('Transición de fundido cruzado (Crossfade):', 'Crossfade:')}</span>
                <span className="font-mono text-amber-400 font-bold">{crossfade}s</span>
              </div>
              <input
                type="range"
                min={0}
                max={3}
                step={0.5}
                value={crossfade}
                onChange={(e) => setCrossfade(parseFloat(e.target.value))}
                className="w-full h-1.5 bg-zinc-800 rounded-lg cursor-pointer accent-amber-500"
              />
            </div>
          )}

          {/* Action buttons */}
          {tracks.length > 0 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
              <button
                onClick={() => setTracks([])}
                className="w-full sm:w-auto px-5 py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-800 text-sm font-medium transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                {L('Vaciar Lista', 'Clear list')}
              </button>

              <button
                onClick={handleMerge}
                className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Layers className="w-4 h-4" />
                {L(`Unir ${tracks.length} Audios y Descargar`, `Join ${tracks.length} tracks`)}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
