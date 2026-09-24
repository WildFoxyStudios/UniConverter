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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="glass-panel w-full max-w-md rounded-2xl p-6 shadow-2xl border border-white/10 text-center relative overflow-hidden">
        {/* Glow accent */}
        <div className="absolute -top-24 -left-24 w-48 h-48 bg-indigo-500/30 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-purple-500/30 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col items-center">
          <div className="w-16 h-16 rounded-full bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center mb-4">
            <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
          </div>

          <h3 className="text-xl font-bold text-white mb-1">
            {lang === 'es' ? 'Procesando Archivo' : 'Processing File'}
          </h3>
          <p className="text-sm text-zinc-400 mb-6">{statusText || defaultStatus}</p>

          {/* Progress Bar */}
          <div className="w-full bg-zinc-800/80 rounded-full h-3 mb-3 p-0.5 overflow-hidden border border-zinc-700/50">
            <div
              className="bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 h-full rounded-full transition-all duration-200 ease-out"
              style={{ width: `${Math.min(100, Math.max(5, progress))}%` }}
            />
          </div>

          <div className="flex justify-between w-full text-xs font-mono text-zinc-400 mb-6">
            <span>{lang === 'es' ? 'Progreso' : 'Progress'}</span>
            <span className="font-semibold text-white">{Math.round(progress)}%</span>
          </div>

          <p className="text-xs text-zinc-500 mb-4">
            {lang === 'es'
              ? '🔒 Tus archivos nunca salen de tu dispositivo.'
              : '🔒 Your files never leave your device.'}
          </p>

          {onCancel && (
            <button
              onClick={onCancel}
              className="px-4 py-2 rounded-xl text-sm font-medium text-zinc-400 hover:text-white bg-zinc-800/60 hover:bg-zinc-800 border border-zinc-700/60 transition-colors flex items-center gap-2 cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>{lang === 'es' ? 'Cancelar' : 'Cancel'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
