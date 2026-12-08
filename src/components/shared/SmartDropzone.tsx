'use client';

import React, { useState, useRef, useEffect } from 'react';
import { UploadCloud, File, Film, Music, FileText, ArrowRight } from 'lucide-react';
import { detectToolsForFile, ToolItem } from '@/lib/tools-registry';
import { formatFileSize } from '@/lib/audio/audio-engine';
import { useI18n } from '@/lib/i18n/context';
import { getTransferPayload, clearTransferPayload } from '@/lib/transfer-bridge';
import Link from 'next/link';
import { fileMatchesAccept, describeAccept } from '@/lib/browser/file-accept';
import { notifyHint } from '@/lib/ui/notify';

type LocalizedText = { es: string; en: string };

interface SmartDropzoneProps {
  onFileSelected?: (file: File) => void;
  onFileSelect?: (file: any) => void;
  onFilesSelected?: (files: File[]) => void;
  acceptedExtensions?: string;
  acceptedFormats?: string[] | string;
  /** Plain text, or both languages so the page needn't read the current one */
  title?: string | LocalizedText;
  subtitle?: string | LocalizedText;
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
  const pick = (text?: string | LocalizedText) =>
    typeof text === 'object' ? (lang === 'es' ? text.es : text.en) : text;
  const displayTitle = pick(title) || defaultTitle;
  const displaySubtitle = pick(subtitle) || defaultSubtitle;
  const [isDragging, setIsDragging] = useState(false);
  const [detectedFile, setDetectedFile] = useState<File | null>(null);
  const [suggestedTools, setSuggestedTools] = useState<ToolItem[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const acceptStr =
    acceptedExtensions ||
    (Array.isArray(acceptedFormats) ? acceptedFormats.join(',') : acceptedFormats);

  const handleIncomingFiles = React.useCallback(
    (incomingList: FileList | File[]) => {
      const all = Array.from(incomingList);
      if (all.length === 0) return;

      // Drag-and-drop and paste bypass the picker's accept filter, so apply it here.
      const fileArray = all.filter((f) => fileMatchesAccept(f, acceptStr));
      const rejected = all.length - fileArray.length;
      if (rejected > 0) {
        const allowed = describeAccept(acceptStr);
        notifyHint(
          `${rejected === 1 ? 'Ese archivo no es compatible' : `${rejected} archivos no son compatibles`} con esta herramienta.${allowed ? ` Formatos admitidos: ${allowed}.` : ''}`,
          `${rejected === 1 ? 'That file is not supported' : `${rejected} files are not supported`} by this tool.${allowed ? ` Supported formats: ${allowed}.` : ''}`
        );
      }
      if (fileArray.length === 0) return;
      if (fileArray.some((f) => f.size === 0)) {
        notifyHint('El archivo está vacío (0 bytes).', 'The file is empty (0 bytes).');
        return;
      }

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
    [onFilesSelected, fileSelectedCallback, multiple, acceptStr]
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

  const IconGlyph = icon === 'video' ? Film : icon === 'audio' ? Music : icon === 'pdf' ? FileText : UploadCloud;

  // If in universal mode and a file has been dropped
  if (detectedFile && !fileSelectedCallback && !onFilesSelected) {
    const DetectedGlyph = detectedFile.type.startsWith('video')
      ? Film
      : detectedFile.type.startsWith('audio')
      ? Music
      : FileText;
    return (
      <div className="w-full rounded-xl border border-zinc-800 bg-zinc-950 animate-in">
        <div className="flex items-center gap-3 border-b border-zinc-850 p-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-zinc-800 text-zinc-300">
            <DetectedGlyph className="h-4 w-4" strokeWidth={1.75} />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-sm font-medium text-zinc-50">{detectedFile.name}</h3>
            <p className="truncate font-mono text-[11px] text-zinc-500">
              {formatFileSize(detectedFile.size)} · {detectedFile.type || (lang === 'es' ? 'Archivo' : 'File')}
            </p>
          </div>
          <button
            onClick={() => {
              setDetectedFile(null);
              setSuggestedTools([]);
            }}
            className="btn btn-ghost h-8 px-2.5 text-xs"
          >
            {t('common.changeFile')}
          </button>
        </div>

        <div className="p-2">
          <p className="eyebrow px-2 pb-1 pt-2">{t('common.suggestedForFile')}</p>
          {suggestedTools.length === 0 ? (
            <p className="px-2 pb-3 pt-1 text-sm text-zinc-500">
              {lang === 'es'
                ? 'No encontramos una herramienta específica para este tipo de archivo.'
                : 'We could not match a tool to this file type.'}
            </p>
          ) : (
            <ul>
              {suggestedTools.map((tool) => (
                <li key={tool.id}>
                  <Link
                    href={tool.path}
                    className="group flex items-center justify-between gap-3 rounded-md px-2 py-2.5 transition-colors hover:bg-zinc-900"
                  >
                    <div className="min-w-0">
                      <h4 className="text-sm font-medium text-zinc-100">{lang === 'es' ? tool.nameEs : tool.name}</h4>
                      <p className="line-clamp-1 text-xs text-zinc-500">
                        {lang === 'es' ? tool.descriptionEs : tool.description}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-zinc-600 transition-all duration-150 group-hover:translate-x-0.5 group-hover:text-indigo-400" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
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
      className={`relative w-full cursor-pointer overflow-hidden rounded-xl border border-dashed transition-colors duration-150 group ${
        isDragging
          ? 'border-indigo-500 bg-indigo-500/[0.06]'
          : 'border-zinc-700 bg-zinc-950 hover:border-zinc-500 hover:bg-zinc-900/60'
      } ${isCompact ? 'p-5 sm:p-6' : 'p-6 sm:p-10'}`}
    >
      <input
        type="file"
        ref={fileInputRef}
        onChange={onFileInputChange}
        accept={acceptStr}
        multiple={multiple}
        className="hidden"
      />

      <div className="relative flex flex-col items-center justify-center text-center">
        <span
          className={`mb-4 flex items-center justify-center rounded-lg border transition-colors duration-150 ${
            isCompact ? 'h-10 w-10' : 'h-12 w-12'
          } ${
            isDragging
              ? 'border-indigo-500/60 text-indigo-400'
              : 'border-zinc-800 text-zinc-400 group-hover:border-zinc-600 group-hover:text-zinc-200'
          }`}
        >
          <IconGlyph className={isCompact ? 'h-[18px] w-[18px]' : 'h-5 w-5'} strokeWidth={1.75} />
        </span>

        <p className={`font-medium text-zinc-50 ${isCompact ? 'text-sm sm:text-base' : 'text-base sm:text-lg'}`}>
          {isDragging ? (lang === 'es' ? 'Suelta para cargar' : 'Release to load') : displayTitle}
        </p>
        <p className="mt-1 mb-5 max-w-sm text-xs text-zinc-500 sm:text-sm">{displaySubtitle}</p>

        <span className="btn btn-primary pointer-events-none h-10 px-4">
          <File className="h-4 w-4" strokeWidth={1.75} />
          {t('common.selectFile')}
        </span>

        <p className="mt-4 hidden items-center gap-1.5 text-xs text-zinc-500 sm:flex">
          {lang === 'es' ? 'También puedes pegar con' : 'You can also paste with'} <span className="kbd">⌘V</span>
        </p>
      </div>
      <span className="sr-only" aria-live="polite">
        {isDragging ? (lang === 'es' ? 'Suelta el archivo' : 'Drop file now') : detectedFile ? detectedFile.name : displaySubtitle}
      </span>
    </div>
  );
}
