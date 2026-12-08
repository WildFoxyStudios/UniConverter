'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Download, RotateCcw, CheckCircle2, ArrowRight, Share2, FileText, Music, Archive } from 'lucide-react';
import { formatFileSize } from '@/lib/audio/audio-engine';
import { ToolItem, TOOLS } from '@/lib/tools-registry';
import { useI18n } from '@/lib/i18n/context';
import { addHistoryEntry } from '@/lib/history';
import { saveTransferPayload } from '@/lib/transfer-bridge';
import Link from 'next/link';
import { track } from '@vercel/analytics';
import { nameForBlobType } from '@/lib/browser/file-accept';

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
  fileName: requestedName,
  fileType,
  originalSize,
  onReset,
  suggestedTools = [],
}: ExportPanelProps) {
  const { t, lang } = useI18n();
  const fileName = nameForBlobType(requestedName, resultBlob.type);
  const [copied, setCopied] = useState<boolean>(false);

  // One object URL per result, revoked only when the result changes or the
  // panel unmounts (not on every re-render).
  const [downloadUrl, setDownloadUrl] = useState('');
  useEffect(() => {
    const url = URL.createObjectURL(resultBlob);
    setDownloadUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [resultBlob]);

  // Record each result once in the private local history.
  const recorded = useRef<Blob | null>(null);
  useEffect(() => {
    if (recorded.current === resultBlob) return;
    recorded.current = resultBlob;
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
  }, [resultBlob, fileName, fileType, originalSize, suggestedTools]);

  const handleDownload = () => {
    if (!downloadUrl) return;
    // Custom event: tool and output type only, never the file name or contents.
    track('file_exported', {
      type: fileType,
      tool: typeof window !== 'undefined' ? window.location.pathname : 'unknown',
    });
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

  const PreviewGlyph = fileType === 'pdf' ? FileText : fileType === 'archive' ? Archive : Music;

  return (
    <div className="mx-auto w-full max-w-3xl overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 animate-in">
      {/* Status */}
      <div className="flex flex-col gap-4 border-b border-zinc-850 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" strokeWidth={1.75} />
          <div>
            <h2 className="text-base font-medium text-zinc-50">{t('common.successTitle')}</h2>
            <p className="mt-0.5 truncate font-mono text-xs text-zinc-500">{fileName}</p>
          </div>
        </div>
        <button onClick={onReset} className="btn btn-ghost h-8 self-start px-2.5 text-xs sm:self-auto">
          <RotateCcw className="h-3.5 w-3.5" />
          {t('common.newFile')}
        </button>
      </div>

      {/* Preview */}
      <div className="border-b border-zinc-850 bg-zinc-900/40 p-4 sm:p-6">
        {fileType === 'video' && downloadUrl && (
          <div className="flex max-h-80 items-center justify-center overflow-hidden rounded-lg bg-black">
            <video src={downloadUrl} controls className="max-h-80 w-auto" />
          </div>
        )}

        {fileType === 'audio' && downloadUrl && (
          <div className="flex flex-col items-center gap-4 py-4">
            <span className="flex h-11 w-11 items-center justify-center rounded-lg border border-zinc-800 text-zinc-400">
              <PreviewGlyph className="h-5 w-5" strokeWidth={1.75} />
            </span>
            <audio src={downloadUrl} controls className="w-full max-w-md" />
          </div>
        )}

        {(fileType === 'pdf' || fileType === 'archive') && (
          <div className="flex items-center gap-3 py-2">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-zinc-800 text-zinc-400">
              <PreviewGlyph className="h-5 w-5" strokeWidth={1.75} />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-zinc-100">{fileName}</p>
              <p className="text-xs text-zinc-500">{fileType === 'pdf' ? t('export.pdfDesc') : t('export.archiveDesc')}</p>
            </div>
          </div>
        )}
      </div>

      {/* File facts */}
      <dl className="grid grid-cols-2 gap-px bg-zinc-850 sm:grid-cols-3">
        <div className="col-span-2 bg-zinc-950 px-5 py-4 sm:col-span-1 sm:px-6">
          <dt className="eyebrow">{t('export.name')}</dt>
          <dd className="mt-1 truncate font-mono text-xs text-zinc-200" title={fileName}>
            {fileName}
          </dd>
        </div>
        <div className="bg-zinc-950 px-5 py-4 sm:px-6">
          <dt className="eyebrow">{t('common.finalSize')}</dt>
          <dd className="mt-1 font-mono text-sm tabular-nums text-zinc-50">{formatFileSize(newSize)}</dd>
        </div>
        <div className="bg-zinc-950 px-5 py-4 sm:px-6">
          <dt className="eyebrow">{originalSize ? t('export.savings') : t('common.originalSize')}</dt>
          <dd className="mt-1 font-mono text-sm tabular-nums">
            {originalSize ? (
              percentSaved > 0 ? (
                <span className="text-emerald-500">
                  −{percentSaved}% <span className="text-zinc-500">({formatFileSize(sizeDiff)})</span>
                </span>
              ) : (
                <span className="text-zinc-300">{formatFileSize(originalSize)}</span>
              )
            ) : (
              <span className="text-zinc-600">—</span>
            )}
          </dd>
        </div>
      </dl>

      {/* Actions */}
      <div className="flex flex-col gap-2 border-t border-zinc-850 p-5 sm:flex-row sm:p-6">
        <button onClick={handleDownload} className="btn btn-primary h-11 flex-1 text-sm">
          <Download className="h-4 w-4" />
          {t('common.download')}
        </button>
        <button onClick={handleCopy} className="btn btn-secondary h-11 text-sm">
          {copied ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <Share2 className="h-4 w-4" />}
          {copied ? t('common.copied') : t('common.share')}
        </button>
      </div>

      {/* Chain */}
      {chainedTools.length > 0 && (
        <div className="border-t border-zinc-850 p-2 sm:p-3">
          <p className="eyebrow px-3 pb-1 pt-2">{t('common.chainHeader')}</p>
          <ul className="grid grid-cols-1 sm:grid-cols-2">
            {chainedTools.map((tool) => {
              const toolTitle = lang === 'es' && tool.nameEs ? tool.nameEs : tool.name;
              const toolDesc = lang === 'es' && tool.descriptionEs ? tool.descriptionEs : tool.description;
              return (
                <li key={tool.id}>
                  <Link
                    href={tool.path}
                    onClick={() => {
                      saveTransferPayload(resultBlob, fileName, tool.id);
                    }}
                    className="group flex items-center justify-between gap-3 rounded-md px-3 py-2.5 transition-colors hover:bg-zinc-900"
                  >
                    <div className="min-w-0">
                      <h4 className="truncate text-sm font-medium text-zinc-100">{toolTitle}</h4>
                      <p className="line-clamp-1 text-xs text-zinc-500">{toolDesc}</p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-zinc-600 transition-all duration-150 group-hover:translate-x-0.5 group-hover:text-indigo-400" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
