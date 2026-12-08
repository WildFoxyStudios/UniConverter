'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Clock, X, Trash2, ExternalLink } from 'lucide-react';
import { CategoryIcon } from '@/components/shared/ToolIcon';
import type { ToolCategory } from '@/lib/tools-registry';
import {
  getHistoryEntries,
  clearHistory,
  deleteHistoryEntry,
  getHistoryStats,
  HistoryEntry,
} from '@/lib/history';
import { formatFileSize } from '@/lib/audio/audio-engine';
import { useI18n } from '@/lib/i18n/context';
import { useScrollLock } from '@/lib/ui/use-scroll-lock';

interface HistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function HistoryModal({ isOpen, onClose }: HistoryModalProps) {
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [stats, setStats] = useState({ totalFiles: 0, totalBytesProcessed: 0, totalBytesSaved: 0 });
  const { lang, t } = useI18n();
  useScrollLock(isOpen);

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
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="history-title"
        className="flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-xl border-t border-zinc-800 bg-zinc-950 pb-[env(safe-area-inset-bottom)] shadow-2xl animate-in sm:max-h-[85vh] sm:max-w-xl sm:rounded-xl sm:border sm:pb-0"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-zinc-850 px-5 py-4">
          <div>
            <h3 id="history-title" className="text-base font-medium text-zinc-50">
              {lang === 'es' ? 'Historial' : 'History'}
            </h3>
            <p className="mt-0.5 text-xs text-zinc-500">
              {lang === 'es' ? 'Guardado solo en este navegador.' : 'Stored only in this browser.'}
            </p>
          </div>
          <div className="flex items-center gap-1">
            {entries.length > 0 && (
              <button
                onClick={() => {
                  if (confirm(lang === 'es' ? '¿Borrar todo el historial?' : 'Clear all history?')) {
                    clearHistory();
                  }
                }}
                className="btn btn-ghost h-8 px-2.5 text-xs hover:!text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {lang === 'es' ? 'Borrar todo' : 'Clear all'}
              </button>
            )}
            <button onClick={onClose} className="btn btn-ghost btn-icon h-8 w-8" aria-label={lang === 'es' ? 'Cerrar' : 'Close'}>
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <dl className="grid grid-cols-3 gap-px border-b border-zinc-850 bg-zinc-850">
          {[
            { label: lang === 'es' ? 'Archivos' : 'Files', value: String(stats.totalFiles) },
            { label: lang === 'es' ? 'Procesado' : 'Processed', value: formatFileSize(stats.totalBytesProcessed) },
            { label: lang === 'es' ? 'Ahorrado' : 'Saved', value: formatFileSize(stats.totalBytesSaved) },
          ].map((stat) => (
            <div key={stat.label} className="bg-zinc-950 px-5 py-3">
              <dt className="eyebrow">{stat.label}</dt>
              <dd className="mt-0.5 font-mono text-sm tabular-nums text-zinc-50">{stat.value}</dd>
            </div>
          ))}
        </dl>

        <div className="flex-1 overflow-y-auto p-1.5">
          {entries.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-14 text-center">
              <Clock className="mb-4 h-5 w-5 text-zinc-600" strokeWidth={1.75} />
              <p className="text-sm text-zinc-200">{lang === 'es' ? 'Todavía no hay nada aquí' : 'Nothing here yet'}</p>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-zinc-500">
                {lang === 'es'
                  ? 'Los archivos que proceses aparecerán aquí para volver a la herramienta con un clic.'
                  : 'Files you process will show up here so you can jump back to the tool.'}
              </p>
            </div>
          ) : (
            <ul>
              {entries.map((item) => {
                const formattedDate = new Date(item.timestamp).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                });
                const cat = (['video', 'audio', 'pdf', 'converters', 'utilities'] as const).includes(
                  item.category as ToolCategory
                )
                  ? (item.category as ToolCategory)
                  : 'utilities';

                return (
                  <li key={item.id} className="group flex items-center gap-3 rounded-md px-2.5 py-2 transition-colors hover:bg-zinc-900">
                    <CategoryIcon category={cat} className="h-4 w-4 shrink-0 text-zinc-500" />
                    <div className="min-w-0 flex-1">
                      <span className="block truncate text-sm text-zinc-100">{item.fileName}</span>
                      <span className="flex items-center gap-1.5 font-mono text-[11px] text-zinc-500">
                        <span className="truncate">{lang === 'es' ? item.toolNameEs : item.toolName}</span>
                        <span className="text-zinc-700">·</span>
                        <span className="tabular-nums">{formatFileSize(item.resultSize)}</span>
                        <span className="text-zinc-700">·</span>
                        <span className="tabular-nums">{formattedDate}</span>
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center opacity-60 transition-opacity group-hover:opacity-100">
                      <Link prefetch={false}
                        href={item.path}
                        onClick={onClose}
                        className="btn btn-ghost btn-icon h-8 w-8"
                        title={lang === 'es' ? 'Abrir herramienta' : 'Open tool'}
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                      <button
                        onClick={() => deleteHistoryEntry(item.id)}
                        className="btn btn-ghost btn-icon h-8 w-8 hover:!text-rose-400"
                        title={lang === 'es' ? 'Eliminar del historial' : 'Remove entry'}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
