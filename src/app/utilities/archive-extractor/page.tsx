'use client';

import React, { useState } from 'react';
import { Archive, File, Folder, Download, RotateCcw } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { extractZipArchive, ExtractedFileItem } from '@/lib/utilities/archive-engine';
import { formatFileSize } from '@/lib/audio/audio-engine';
import { notifyFailure } from '@/lib/ui/notify';

export default function ArchiveExtractorPage() {
  const [file, setFile] = useState<File | null>(null);
  const [extractedFiles, setExtractedFiles] = useState<ExtractedFileItem[]>([]);
  const [totalFileCount, setTotalFileCount] = useState<number>(0);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  const handleFileSelect = async (selectedFile: File) => {
    setFile(selectedFile);
    setIsProcessing(true);

    try {
      const result = await extractZipArchive(selectedFile);
      setExtractedFiles(result.files);
      setTotalFileCount(result.totalFiles);
    } catch (err: unknown) {
      notifyFailure('No se pudo descomprimir el archivo.', 'Could not extract the archive.', err);
    } finally {
      setIsProcessing(false);
    }
  };

  const downloadSingleFile = (item: ExtractedFileItem) => {
    if (!item.blob) return;
    const url = URL.createObjectURL(item.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = item.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleReset = () => {
    setFile(null);
    setExtractedFiles([]);
    setTotalFileCount(0);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title="Descompresor de Archivos (ZIP)"
        description="Abre, explora la estructura y descarga los archivos de cualquier archivo ZIP sin instalar programas."
        category="utilities"
        categoryName="Utilidades"
        currentToolId="archive-extractor"
      />

      <ProcessingOverlay isProcessing={isProcessing} progress={65} statusText="Descomprimiendo entradas del archivo ZIP..." />

      {!file ? (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            onFileSelected={handleFileSelect}
            acceptedExtensions=".zip,application/zip,application/x-zip-compressed"
            title={{ es: 'Selecciona o arrastra un archivo ZIP para extraer', en: 'Choose or drop a ZIP file to extract' }}
            subtitle={{ es: 'Explora el contenido de archivos comprimidos al instante', en: 'Browse the contents of compressed files' }}
            icon="universal"
          />
        </div>
      ) : (
        <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-zinc-800 shadow-2xl space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center font-bold">
                <Archive className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-white text-sm truncate max-w-xs sm:max-w-md">{file.name}</h3>
                <p className="text-xs text-zinc-400">
                  {totalFileCount} archivos encontrados • {formatFileSize(file.size)}
                </p>
              </div>
            </div>

            <button
              onClick={handleReset}
              className="text-xs text-zinc-400 hover:text-white px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Nuevo Archivo
            </button>
          </div>

          {/* Files List */}
          <div className="space-y-2 max-h-[500px] overflow-y-auto pr-2">
            {extractedFiles.map((item, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between p-3 rounded-xl bg-zinc-900/60 border border-zinc-800/80 hover:border-zinc-700 transition-colors"
              >
                <div className="flex items-center gap-3">
                  {item.isDir ? (
                    <Folder className="w-4 h-4 text-amber-400 flex-shrink-0" />
                  ) : (
                    <File className="w-4 h-4 text-blue-400 flex-shrink-0" />
                  )}
                  <div>
                    <span className="text-xs font-mono text-zinc-200 block truncate max-w-sm sm:max-w-md">
                      {item.relativePath}
                    </span>
                    {!item.isDir && (
                      <span className="text-[10px] text-zinc-500 font-mono">
                        {formatFileSize(item.size)}
                      </span>
                    )}
                  </div>
                </div>

                {!item.isDir && item.blob && (
                  <button
                    onClick={() => downloadSingleFile(item)}
                    className="px-3 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 hover:text-white text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Descargar
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
