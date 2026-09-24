'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Clock,
  X,
  Trash2,
  ExternalLink,
  ShieldCheck,
  Video,
  Music,
  FileText,
  Repeat,
  Sparkles,
  HardDrive,
  TrendingDown,
} from 'lucide-react';
import {
  getHistoryEntries,
  clearHistory,
  deleteHistoryEntry,
  getHistoryStats,
  HistoryEntry,
} from '@/lib/history';
import { formatFileSize } from '@/lib/audio/audio-engine';
import { useI18n } from '@/lib/i18n/context';

interface HistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function HistoryModal({ isOpen, onClose }: HistoryModalProps) {
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [stats, setStats] = useState({ totalFiles: 0, totalBytesProcessed: 0, totalBytesSaved: 0 });
  const { lang, t } = useI18n();

  const loadData = () => {
    setEntries(getHistoryEntries());
    setStats(getHistoryStats());
  };

  useEffect(() => {
    if (isOpen) {
      loadData();
    }
  }, [isOpen]);

  useEffect(() => {
    const handleUpdate = () => loadData();
    window.addEventListener('uniconverter:history-updated', handleUpdate);
    window.addEventListener('unicomberter:history-updated', handleUpdate);
    return () => {
      window.removeEventListener('uniconverter:history-updated', handleUpdate);
      window.removeEventListener('unicomberter:history-updated', handleUpdate);
    };
  }, []);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="glass-panel w-full max-w-2xl rounded-3xl border border-zinc-700/80 shadow-2xl overflow-hidden flex flex-col max-h-[85vh] bg-zinc-950/95"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                {lang === 'es' ? 'Historial de Conversiones' : 'Recent Conversions History'}
              </h3>
              <p className="text-[11px] text-zinc-400">
                {lang === 'es'
                  ? 'Archivos procesados localmente en tu navegador'
                  : 'Files processed locally in your browser'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {entries.length > 0 && (
              <button
                onClick={() => {
                  if (confirm(lang === 'es' ? '¿Borrar todo el historial?' : 'Clear all history?')) {
                    clearHistory();
                  }
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-xl transition cursor-pointer"
                title={lang === 'es' ? 'Borrar historial' : 'Clear history'}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{lang === 'es' ? 'Limpiar' : 'Clear'}</span>
              </button>
            )}

            <button
              onClick={onClose}
              className="p-1.5 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800/80 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Stats Strip */}
        <div className="grid grid-cols-3 gap-2 p-4 bg-zinc-900/50 border-b border-zinc-800/60 text-center">
          <div className="p-2.5 rounded-2xl bg-zinc-900/80 border border-zinc-800">
            <span className="text-[10px] text-zinc-400 block font-medium">
              {lang === 'es' ? 'Archivos' : 'Total Files'}
            </span>
            <span className="text-base font-bold text-white">{stats.totalFiles}</span>
          </div>

          <div className="p-2.5 rounded-2xl bg-zinc-900/80 border border-zinc-800">
            <span className="text-[10px] text-zinc-400 block font-medium">
              {lang === 'es' ? 'Procesado' : 'Processed'}
            </span>
            <span className="text-base font-bold text-indigo-400">
              {formatFileSize(stats.totalBytesProcessed)}
            </span>
          </div>

          <div className="p-2.5 rounded-2xl bg-zinc-900/80 border border-zinc-800">
            <span className="text-[10px] text-zinc-400 block font-medium">
              {lang === 'es' ? 'Ahorro' : 'Saved'}
            </span>
            <span className="text-base font-bold text-emerald-400">
              {formatFileSize(stats.totalBytesSaved)}
            </span>
          </div>
        </div>

        {/* Entries List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {entries.length === 0 ? (
            <div className="py-12 text-center flex flex-col items-center justify-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-600">
                <Clock className="w-6 h-6" />
              </div>
              <div className="text-sm font-medium text-zinc-400">
                {lang === 'es' ? 'Aún no hay archivos en el historial' : 'No history items yet'}
              </div>
              <p className="text-xs text-zinc-500 max-w-xs">
                {lang === 'es'
                  ? 'Cada vez que proceses o descargues un video, audio o PDF aparecerá aquí.'
                  : 'Whenever you process or export video, audio, or PDF files, they will appear here.'}
              </p>
            </div>
          ) : (
            entries.map((item) => {
              const formattedDate = new Date(item.timestamp).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              });

              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-3.5 rounded-2xl bg-zinc-900/60 hover:bg-zinc-850 border border-zinc-800/80 transition-all group"
                >
                  <div className="flex items-center gap-3 min-w-0 pr-3">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        item.category === 'video'
                          ? 'bg-purple-500/10 text-purple-400 border border-purple-500/30'
                          : item.category === 'audio'
                          ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                          : item.category === 'pdf'
                          ? 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                          : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                      }`}
                    >
                      {item.category === 'video' && <Video className="w-4 h-4" />}
                      {item.category === 'audio' && <Music className="w-4 h-4" />}
                      {item.category === 'pdf' && <FileText className="w-4 h-4" />}
                      {item.category === 'converters' && <Repeat className="w-4 h-4" />}
                      {item.category === 'utilities' && <Sparkles className="w-4 h-4" />}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-white truncate max-w-xs sm:max-w-sm">
                          {item.fileName}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-zinc-400">
                        <span>{lang === 'es' ? item.toolNameEs : item.toolName}</span>
                        <span>•</span>
                        <span className="text-zinc-300 font-mono">{formatFileSize(item.resultSize)}</span>
                        <span>•</span>
                        <span>{formattedDate}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      href={item.path}
                      onClick={onClose}
                      className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition"
                      title={lang === 'es' ? 'Abrir herramienta' : 'Open tool'}
                    >
                      <ExternalLink className="w-4 h-4" />
                    </Link>

                    <button
                      onClick={() => deleteHistoryEntry(item.id)}
                      className="p-2 rounded-xl text-zinc-500 hover:text-rose-400 hover:bg-zinc-800 transition"
                      title={lang === 'es' ? 'Eliminar del historial' : 'Remove entry'}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Privacy Note Footer */}
        <div className="px-6 py-3 bg-zinc-950 border-t border-zinc-800 flex items-center justify-between text-[11px] text-zinc-400">
          <div className="flex items-center gap-1.5 text-emerald-400 font-medium">
            <ShieldCheck className="w-4 h-4" />
            <span>
              {lang === 'es'
                ? 'Privacidad garantizada • Los datos nunca salen de este navegador'
                : 'Privacy Guaranteed • Data never leaves this device'}
            </span>
          </div>
          <span className="text-zinc-500">UniConverter Local Store</span>
        </div>
      </div>
    </div>
  );
}
