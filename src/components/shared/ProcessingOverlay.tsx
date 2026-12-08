'use client';

import React from 'react';
import { Loader2, X } from 'lucide-react';
import { useI18n } from '@/lib/i18n/context';

interface ProcessingOverlayProps {
  isProcessing: boolean;
  progress: number;
  statusText?: string;
  onCancel?: () => void;
}

export function ProcessingOverlay({
  isProcessing,
  progress,
  statusText,
  onCancel,
}: ProcessingOverlayProps) {
  const { lang } = useI18n();
  if (!isProcessing) return null;

  const defaultStatus = lang === 'es' ? 'Procesando en tu navegador...' : 'Processing in your browser...';

  const pct = Math.round(Math.min(100, Math.max(0, progress)));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px] animate-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="processing-title"
    >
      <div className="w-full max-w-sm rounded-xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="eyebrow mb-2 flex items-center gap-2">
              <Loader2 className="h-3 w-3 animate-spin" />
              {lang === 'es' ? 'Procesando' : 'Processing'}
            </p>
            <h3 id="processing-title" className="text-base font-medium text-zinc-50">
              {statusText || defaultStatus}
            </h3>
          </div>
          <span className="font-mono text-2xl tabular-nums text-zinc-50" aria-live="polite">
            {pct}
            <span className="text-sm text-zinc-500">%</span>
          </span>
        </div>

        <div
          className="h-1 w-full overflow-hidden rounded-full bg-zinc-850"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
        >
          <div
            className="h-full rounded-full bg-indigo-500 transition-[width] duration-300 ease-out"
            style={{ width: `${Math.max(2, pct)}%` }}
          />
        </div>

        <div className="mt-5 flex items-center justify-between gap-3">
          <p className="font-mono text-[11px] text-zinc-500">
            {lang === 'es' ? 'Nada sale de este dispositivo' : 'Nothing leaves this device'}
          </p>
          {onCancel && (
            <button onClick={onCancel} className="btn btn-ghost h-8 px-2.5 text-xs">
              <X className="h-3.5 w-3.5" />
              {lang === 'es' ? 'Cancelar' : 'Cancel'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
