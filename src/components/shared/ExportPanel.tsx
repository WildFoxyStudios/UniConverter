'use client';

import React, { useEffect, useState, useMemo } from 'react';
import confetti from 'canvas-confetti';
import { Download, RotateCcw, CheckCircle2, ArrowRight, Share2, Sparkles, FileText, Music, Archive } from 'lucide-react';
import { formatFileSize } from '@/lib/audio/audio-engine';
import { ToolItem, TOOLS } from '@/lib/tools-registry';
import { useI18n } from '@/lib/i18n/context';
import { addHistoryEntry } from '@/lib/history';
import { saveTransferPayload } from '@/lib/transfer-bridge';
import Link from 'next/link';

interface ExportPanelProps {
  resultBlob: Blob;
  fileName: string;
  fileType: 'video' | 'audio' | 'pdf' | 'image' | 'archive' | 'file';
  originalSize?: number;
  onReset: () => void;
  suggestedTools?: string[]; // IDs of tools to chain into
}

export function ExportPanel({
  resultBlob,
  fileName,
  fileType,
  originalSize,
  onReset,
  suggestedTools = [],
}: ExportPanelProps) {
  const { t, lang } = useI18n();
  const [copied, setCopied] = useState<boolean>(false);

  const downloadUrl = useMemo(() => {
    return URL.createObjectURL(resultBlob);
  }, [resultBlob]);

  useEffect(() => {
    // Trigger celebratory confetti on initial load
    try {
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.7 },
        colors: ['#6366f1', '#a855f7', '#ec4899', '#10b981'],
      });
    } catch {
      // ignore
    }

    // Auto-record to private local history
    try {
      const category = (fileType === 'archive' || fileType === 'image' || fileType === 'file') ? 'utilities' : fileType;
      addHistoryEntry({
        toolId: suggestedTools[0] || 'uniconverter-tool',
        toolName: fileName,
        toolNameEs: fileName,
        category,
        fileName,
        originalSize,
        resultSize: resultBlob.size,
        path: typeof window !== 'undefined' ? window.location.pathname : '/',
      });
    } catch {
      // ignore
    }

    return () => {
      URL.revokeObjectURL(downloadUrl);
    };
  }, [downloadUrl, fileName, fileType, originalSize, resultBlob.size, suggestedTools]);

  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = downloadUrl;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const newSize = resultBlob.size;
  const sizeDiff = originalSize ? originalSize - newSize : 0;
  const percentSaved = originalSize && sizeDiff > 0 ? Math.round((sizeDiff / originalSize) * 100) : 0;

  const chainedTools: ToolItem[] = suggestedTools
    .map((id) => TOOLS.find((t) => t.id === id))
    .filter(Boolean) as ToolItem[];

  return (
    <div className="w-full max-w-3xl mx-auto glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-8 border border-white/10 shadow-2xl relative overflow-hidden animate-in zoom-in-95 duration-200">
      {/* Background glow */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header status */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 pb-6 border-b border-zinc-800">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg sm:text-xl font-bold text-white">{t('common.successTitle')}</h2>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                {t('common.successBadge')}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-zinc-400">{t('common.successDesc')}</p>
          </div>
        </div>

        <button
          onClick={onReset}
          className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs sm:text-sm font-medium text-zinc-300 hover:text-white bg-zinc-800/80 hover:bg-zinc-800 border border-zinc-700/60 transition-all flex items-center justify-center gap-2 cursor-pointer touch-manipulation"
        >
          <RotateCcw className="w-4 h-4" />
          <span>{t('common.newFile')}</span>
        </button>
      </div>

      {/* Preview Section */}
      <div className="bg-zinc-950/70 rounded-2xl border border-zinc-800/80 p-3 sm:p-4 mb-6">
        {fileType === 'video' && downloadUrl && (
          <div className="rounded-xl overflow-hidden bg-black max-h-80 flex items-center justify-center">
            <video src={downloadUrl} controls className="max-h-80 w-auto rounded-lg" />
          </div>
        )}

        {fileType === 'audio' && downloadUrl && (
          <div className="py-4 sm:py-6 px-2 sm:px-4 flex flex-col items-center gap-4">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Music className="w-7 h-7 sm:w-8 sm:h-8" />
            </div>
            <audio src={downloadUrl} controls className="w-full max-w-md accent-indigo-500" />
          </div>
        )}

        {fileType === 'pdf' && (
          <div className="py-4 sm:py-6 px-2 sm:px-4 flex flex-col items-center gap-3 text-center">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-rose-500/20 border border-rose-500/30 flex items-center justify-center text-rose-400">
              <FileText className="w-7 h-7 sm:w-8 sm:h-8" />
            </div>
            <div className="max-w-full px-2">
              <p className="font-semibold text-white truncate max-w-xs sm:max-w-md">{fileName}</p>
              <p className="text-xs text-zinc-400">{t('export.pdfDesc')}</p>
            </div>
          </div>
        )}

        {fileType === 'archive' && (
          <div className="py-4 sm:py-6 px-2 sm:px-4 flex flex-col items-center gap-3 text-center">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-blue-500/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
              <Archive className="w-7 h-7 sm:w-8 sm:h-8" />
            </div>
            <div className="max-w-full px-2">
              <p className="font-semibold text-white truncate max-w-xs sm:max-w-md">{fileName}</p>
              <p className="text-xs text-zinc-400">{t('export.archiveDesc')}</p>
            </div>
          </div>
        )}

        {/* File Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4 pt-4 border-t border-zinc-800/80 text-xs sm:text-sm">
          <div>
            <span className="text-[10px] sm:text-xs text-zinc-500 block">{t('export.name')}</span>
            <span className="font-mono text-zinc-300 truncate block text-xs" title={fileName}>
              {fileName}
            </span>
          </div>
          <div>
            <span className="text-[10px] sm:text-xs text-zinc-500 block">{t('common.finalSize')}</span>
            <span className="font-semibold text-emerald-400">{formatFileSize(newSize)}</span>
          </div>
          {originalSize && (
            <div className="col-span-2 sm:col-span-1">
              <span className="text-[10px] sm:text-xs text-zinc-500 block">{t('export.savings')}</span>
              <span className="text-zinc-300 text-xs">
                {percentSaved > 0 ? (
                  <span className="text-emerald-400 font-semibold">
                    -{percentSaved}% ({formatFileSize(sizeDiff)})
                  </span>
                ) : (
                  <span>
                    {t('common.originalSize')}: {formatFileSize(originalSize)}
                  </span>
                )}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Main Action Buttons */}
      <div className="flex flex-col sm:flex-row items-center gap-3 mb-6 sm:mb-8">
        <button
          onClick={handleDownload}
          className="w-full sm:flex-1 py-3.5 sm:py-4 px-6 rounded-xl sm:rounded-2xl bg-gradient-to-r from-indigo-500 via-purple-600 to-pink-600 hover:from-indigo-600 hover:via-purple-700 hover:to-pink-700 text-white font-bold text-sm sm:text-base shadow-lg shadow-indigo-500/25 transition-all transform active:scale-[0.98] flex items-center justify-center gap-3 cursor-pointer touch-manipulation min-h-[48px]"
        >
          <Download className="w-5 h-5" />
          <span>{t('common.download')}</span>
        </button>

        <button
          onClick={handleCopy}
          className="w-full sm:w-auto py-3.5 sm:py-4 px-6 rounded-xl sm:rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-semibold text-sm border border-zinc-700 transition-colors flex items-center justify-center gap-2 cursor-pointer touch-manipulation min-h-[48px]"
        >
          <Share2 className="w-4 h-4" />
          <span>{copied ? t('common.copied') : t('common.share')}</span>
        </button>
      </div>

      {/* Next actions / Chain Tools */}
      {chainedTools.length > 0 && (
        <div className="pt-6 border-t border-zinc-800">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-3">
            <Sparkles className="w-4 h-4 text-purple-400" />
            <span>{t('common.chainHeader')}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {chainedTools.map((tool) => {
              const toolTitle = lang === 'es' && tool.nameEs ? tool.nameEs : tool.name;
              const toolDesc = lang === 'es' && tool.descriptionEs ? tool.descriptionEs : tool.description;
              return (
                <Link
                  key={tool.id}
                  href={tool.path}
                  onClick={() => {
                    saveTransferPayload(resultBlob, fileName, tool.id);
                  }}
                  className="flex items-center justify-between p-3.5 rounded-xl bg-zinc-900/60 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 transition-all group touch-manipulation"
                >
                  <div className="min-w-0 pr-2">
                    <h4 className="text-sm font-semibold text-zinc-200 group-hover:text-white truncate">
                      {toolTitle}
                    </h4>
                    <p className="text-xs text-zinc-400 line-clamp-1">{toolDesc}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-zinc-500 group-hover:text-indigo-400 group-hover:translate-x-1 transition-all shrink-0" />
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
