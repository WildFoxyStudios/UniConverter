'use client';

import React, { useState } from 'react';
import { FileCode, Copy, Check, Download, RotateCcw } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { useI18n } from '@/lib/i18n/context';
import { notifyFailure } from '@/lib/ui/notify';

export default function PdfToTextPage() {
  const [file, setFile] = useState<File | null>(null);
  const [extractedText, setExtractedText] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const { lang } = useI18n();

  const handleFileSelect = async (selectedFile: File) => {
    setFile(selectedFile);
    setIsProcessing(true);
    setProgress(20);

    try {
      const buffer = await selectedFile.arrayBuffer();
      const pdfjs = await import('pdfjs-dist');
      pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

      const loadingTask = pdfjs.getDocument({ data: new Uint8Array(buffer) });
      const pdf = await loadingTask.promise;
      const numPages = pdf.numPages;

      let fullText = '';

      for (let i = 1; i <= numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items
          .map((item: any) => item.str)
          .join(' ');

        fullText += `--- ${lang === 'es' ? 'PÁGINA' : 'PAGE'} ${i} ---\n\n${pageText}\n\n`;
        setProgress(20 + Math.round((i / numPages) * 75));
      }

      setExtractedText(fullText.trim());
    } catch (err: unknown) {
      notifyFailure('No se pudo extraer el texto.', 'Could not extract the text.', err);
    } finally {
      setIsProcessing(false);
      setProgress(0);
    }
  };

  const copyText = () => {
    navigator.clipboard.writeText(extractedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadTextFile = () => {
    const blob = new Blob([extractedText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${file?.name.replace(/\.[^/.]+$/, '')}_texto.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleReset = () => {
    setFile(null);
    setExtractedText('');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title={lang === 'es' ? 'Extraer Texto de PDF (PDF a Texto)' : 'PDF to Text Extractor'}
        description={
          lang === 'es'
            ? 'Extrae todo el contenido de texto, párrafos y tablas de tu PDF para copiarlo o guardarlo como archivo TXT.'
            : 'Extract raw text, paragraphs, and content from any PDF document to copy to clipboard or download as TXT.'
        }
        category="pdf"
        categoryName={lang === 'es' ? 'Herramientas de PDF' : 'PDF Tools'}
        currentToolId="pdf-pdf-to-text"
      />

      <ProcessingOverlay isProcessing={isProcessing} progress={progress} statusText="Extracting text streams from document..." />

      {!file ? (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            onFileSelected={handleFileSelect}
            acceptedExtensions="application/pdf,.pdf"
            title={lang === 'es' ? 'Selecciona o arrastra el PDF para extraer su texto' : 'Select or drop PDF to extract text'}
            subtitle={lang === 'es' ? 'Extrae el texto completo sin subirlo a la nube' : 'Extract complete text without cloud uploads'}
            icon="pdf"
          />
        </div>
      ) : (
        <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-zinc-800 shadow-2xl space-y-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-4 border-b border-zinc-800">
            <div>
              <h3 className="font-bold text-white text-base truncate max-w-sm sm:max-w-md">{file.name}</h3>
              <p className="text-xs text-zinc-400">
                {extractedText.length} {lang === 'es' ? 'caracteres extraídos' : 'characters extracted'}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={copyText}
                className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? (lang === 'es' ? '¡Copiado!' : 'Copied!') : (lang === 'es' ? 'Copiar Texto' : 'Copy Text')}
              </button>

              <button
                onClick={downloadTextFile}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md"
              >
                <Download className="w-3.5 h-3.5" />
                {lang === 'es' ? 'Descargar TXT' : 'Download TXT'}
              </button>
            </div>
          </div>

          {/* Text Area Reader */}
          <textarea
            readOnly
            value={extractedText}
            rows={16}
            className="w-full p-4 rounded-2xl bg-zinc-950 font-mono text-xs text-zinc-300 border border-zinc-850 focus:outline-none resize-y leading-relaxed"
          />

          <div className="flex justify-between items-center pt-2">
            <button
              onClick={handleReset}
              className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-800 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {lang === 'es' ? 'Cambiar PDF' : 'Change PDF'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
