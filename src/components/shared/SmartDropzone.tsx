'use client';

import React, { useState, useRef, useEffect } from 'react';
import { UploadCloud, File, Film, Music, FileText, Sparkles, ArrowRight, ShieldCheck } from 'lucide-react';
import { detectToolsForFile, ToolItem } from '@/lib/tools-registry';
import { formatFileSize } from '@/lib/audio/audio-engine';
import { useI18n } from '@/lib/i18n/context';
import { getTransferPayload, clearTransferPayload } from '@/lib/transfer-bridge';
import Link from 'next/link';

interface SmartDropzoneProps {
  onFileSelected?: (file: File) => void;
  onFileSelect?: (file: any) => void;
  onFilesSelected?: (files: File[]) => void;
  acceptedExtensions?: string;
  acceptedFormats?: string[] | string;
  title?: string;
  subtitle?: string;
  icon?: 'video' | 'audio' | 'pdf' | 'universal';
  isCompact?: boolean;
  multiple?: boolean;
}

export function SmartDropzone({
  onFileSelected,
  onFileSelect,
  onFilesSelected,
  acceptedExtensions,
  acceptedFormats,
  title,
  subtitle,
  icon = 'universal',
  isCompact = false,
  multiple = false,
}: SmartDropzoneProps) {
  const fileSelectedCallback = onFileSelected || onFileSelect;
  const { t, lang } = useI18n();
  const defaultTitle = t('hero.dropzoneTitle');
  const defaultSubtitle = t('hero.dropzoneSubtitle');
  const displayTitle = title || defaultTitle;
  const displaySubtitle = subtitle || defaultSubtitle;
  const [isDragging, setIsDragging] = useState(false);
  const [detectedFile, setDetectedFile] = useState<File | null>(null);
  const [suggestedTools, setSuggestedTools] = useState<ToolItem[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const acceptStr =
    acceptedExtensions ||
    (Array.isArray(acceptedFormats) ? acceptedFormats.join(',') : acceptedFormats);

  const handleIncomingFiles = React.useCallback(
    (incomingList: FileList | File[]) => {
      const fileArray = Array.from(incomingList);
      if (fileArray.length === 0) return;

      if (onFilesSelected) {
        onFilesSelected(fileArray);
        return;
      }
      if (fileSelectedCallback) {
        (fileSelectedCallback as (arg: any) => void)(multiple ? fileArray : fileArray[0]);
        return;
      }
      // Universal home mode: detect tools
      setDetectedFile(fileArray[0]);
      const tools = detectToolsForFile(fileArray[0]);
      setSuggestedTools(tools);
    },
    [onFilesSelected, fileSelectedCallback, multiple]
  );

  // Check for bridged file from a previous tool
  useEffect(() => {
    if (fileSelectedCallback) {
      const payload = getTransferPayload();
      if (payload) {
        clearTransferPayload();
        fileSelectedCallback(payload.file);
      }
    }
  }, [fileSelectedCallback]);

  // Clipboard paste listener
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      if (e.clipboardData && e.clipboardData.files.length > 0) {
        handleIncomingFiles(e.clipboardData.files);
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [handleIncomingFiles]);

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = () => {
    setIsDragging(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleIncomingFiles(e.dataTransfer.files);
    }
  };

  const onFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleIncomingFiles(e.target.files);
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fileInputRef.current?.click();
    }
  };

  // If in universal mode and a file has been dropped
  if (detectedFile && !fileSelectedCallback && !onFilesSelected) {
    return (
      <div className="w-full max-w-2xl mx-auto glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-8 border border-white/10 shadow-2xl animate-in zoom-in-95 duration-200">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-zinc-800 mb-6">
          <div className="flex items-center gap-3 min-w-0 max-w-full">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shrink-0">
              {detectedFile.type.startsWith('video') ? (
                <Film className="w-5 h-5 sm:w-6 sm:h-6" />
              ) : detectedFile.type.startsWith('audio') ? (
                <Music className="w-5 h-5 sm:w-6 sm:h-6" />
              ) : (
                <FileText className="w-5 h-5 sm:w-6 sm:h-6" />
              )}
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-white truncate max-w-[200px] sm:max-w-md">{detectedFile.name}</h3>
              <p className="text-xs text-zinc-400 font-mono truncate">
                {formatFileSize(detectedFile.size)} • {detectedFile.type || 'Archivo detectado'}
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              setDetectedFile(null);
              setSuggestedTools([]);
            }}
            className="w-full sm:w-auto text-xs text-zinc-400 hover:text-white px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 transition cursor-pointer text-center"
          >
            {t('common.changeFile')}
          </button>
        </div>

        <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-400">
          <Sparkles className="w-4 h-4" />
          {t('common.suggestedForFile')}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {suggestedTools.map((tool) => (
            <Link
              key={tool.id}
              href={tool.path}
              className="flex items-center justify-between p-4 rounded-2xl bg-zinc-900/80 hover:bg-zinc-850 border border-zinc-800 hover:border-indigo-500/50 transition-all group"
            >
              <div>
                <h4 className="text-sm font-semibold text-zinc-100 group-hover:text-indigo-300">
                  {lang === 'es' ? tool.nameEs : tool.name}
                </h4>
                <p className="text-xs text-zinc-400 line-clamp-1">
                  {lang === 'es' ? tool.descriptionEs : tool.description}
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-zinc-500 group-hover:text-indigo-400 group-hover:translate-x-1 transition-all shrink-0" />
            </Link>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      onClick={() => fileInputRef.current?.click()}
      onKeyDown={onKeyDown}
      role="button"
      tabIndex={0}
      aria-label={displayTitle}
      className={`relative w-full rounded-2xl sm:rounded-3xl border-2 border-dashed transition-all duration-200 cursor-pointer overflow-hidden group ${
        isDragging
          ? 'border-indigo-500 bg-indigo-500/10 scale-[1.01]'
          : 'border-zinc-750 hover:border-zinc-500 bg-zinc-900/40 hover:bg-zinc-900/70'
      } ${isCompact ? 'p-4 sm:p-6' : 'p-5 sm:p-8 md:p-12'}`}
    >
      <input
        type="file"
        ref={fileInputRef}
        onChange={onFileInputChange}
        accept={acceptStr}
        multiple={multiple}
        className="hidden"
      />

      <div className="flex flex-col items-center justify-center text-center relative z-10">
        {/* Modern Icon Box with glowing ring */}
        <div
          className={`rounded-2xl flex items-center justify-center mb-4 transition-transform group-hover:scale-110 duration-200 ${
            isCompact ? 'w-12 h-12' : 'w-14 sm:w-16 h-14 sm:h-16'
          } ${
            icon === 'video'
              ? 'bg-purple-500/10 border border-purple-500/30 text-purple-400'
              : icon === 'audio'
              ? 'bg-amber-500/10 border border-amber-500/30 text-amber-400'
              : icon === 'pdf'
              ? 'bg-rose-500/10 border border-rose-500/30 text-rose-400'
              : 'bg-indigo-500/10 border border-indigo-500/30 text-indigo-400'
          }`}
        >
          {icon === 'video' ? (
            <Film className={isCompact ? 'w-6 h-6' : 'w-7 sm:w-8 h-7 sm:h-8'} />
          ) : icon === 'audio' ? (
            <Music className={isCompact ? 'w-6 h-6' : 'w-7 sm:w-8 h-7 sm:h-8'} />
          ) : icon === 'pdf' ? (
            <FileText className={isCompact ? 'w-6 h-6' : 'w-7 sm:w-8 h-7 sm:h-8'} />
          ) : (
            <UploadCloud className={isCompact ? 'w-6 h-6' : 'w-7 sm:w-8 h-7 sm:h-8'} />
          )}
        </div>

        <h3 className="text-base sm:text-xl font-bold text-white mb-1 group-hover:text-indigo-300 transition-colors">
          {displayTitle}
        </h3>
        <p className="text-xs sm:text-sm text-zinc-400 mb-4 max-w-sm sm:max-w-md">{displaySubtitle}</p>

        <span
          className="px-6 py-3 min-h-[44px] rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-semibold text-sm shadow-md shadow-indigo-500/20 transition-all flex items-center gap-2 pointer-events-none"
        >
          <File className="w-4 h-4" />
          {t('common.selectFile')}
        </span>

        <div className="mt-4 flex items-center gap-2 text-[11px] sm:text-xs text-zinc-500">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>{t('common.dropzoneClientInfo')}</span>
        </div>
      </div>
      <span className="sr-only" aria-live="polite">
        {isDragging ? 'Drop file now' : detectedFile ? detectedFile.name : displaySubtitle}
      </span>
    </div>
  );
}
