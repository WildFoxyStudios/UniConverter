'use client';

import React, { useState } from 'react';
import {
  FileText,
  ShieldCheck,
  Save,
  Trash2,
  Calendar,
  User,
  Sparkles,
  RotateCcw,
  CheckCircle2,
} from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import {
  getPdfMetadata,
  updatePdfMetadata,
  scrubPdfMetadata,
  PdfMetadata,
} from '@/lib/pdf/pdf-metadata-engine';
import { useI18n } from '@/lib/i18n/context';

export default function PdfMetadataPage() {
  const { lang } = useI18n();
  const [file, setFile] = useState<File | null>(null);
  const [metadata, setMetadata] = useState<PdfMetadata | null>(null);
  const [fileBytes, setFileBytes] = useState<ArrayBuffer | null>(null);

  // Form states
  const [title, setTitle] = useState<string>('');
  const [author, setAuthor] = useState<string>('');
  const [subject, setSubject] = useState<string>('');
  const [keywords, setKeywords] = useState<string>('');
  const [creator, setCreator] = useState<string>('');
  const [producer, setProducer] = useState<string>('');

  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const [outputFileName, setOutputFileName] = useState<string>('');

  const handleFileSelect = async (selectedFile: File) => {
    setFile(selectedFile);
    setIsProcessing(true);
    setProgress(30);

    try {
      const buffer = await selectedFile.arrayBuffer();
      setFileBytes(buffer);
      setProgress(70);
      const meta = await getPdfMetadata(buffer);
      setMetadata(meta);

      setTitle(meta.title || '');
      setAuthor(meta.author || '');
      setSubject(meta.subject || '');
      setKeywords((meta.keywords || []).join(', '));
      setCreator(meta.creator || '');
      setProducer(meta.producer || '');
      setProgress(100);
    } catch (err: unknown) {
      alert(lang === 'es' ? 'Error al leer metadatos: ' + (err as Error).message : 'Error reading PDF metadata: ' + (err as Error).message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSaveMetadata = async () => {
    if (!fileBytes || !file) return;
    setIsProcessing(true);
    setProgress(40);

    try {
      const kwList = keywords.split(',').map((k) => k.trim()).filter(Boolean);
      const modifiedBytes = await updatePdfMetadata(fileBytes, {
        title,
        author,
        subject,
        keywords: kwList,
        creator,
        producer,
        modificationDate: new Date(),
      });
      setProgress(100);

      const blob = new Blob([modifiedBytes as BlobPart], { type: 'application/pdf' });
      setResultBlob(blob);
      setOutputFileName(file.name.replace(/\.pdf$/i, '_updated.pdf'));
    } catch (err: unknown) {
      alert((err as Error).message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleScrubMetadata = async () => {
    if (!fileBytes || !file) return;
    setIsProcessing(true);
    setProgress(40);

    try {
      const cleanBytes = await scrubPdfMetadata(fileBytes);
      setProgress(100);

      const blob = new Blob([cleanBytes as BlobPart], { type: 'application/pdf' });
      setResultBlob(blob);
      setOutputFileName(file.name.replace(/\.pdf$/i, '_sanitized.pdf'));
    } catch (err: unknown) {
      alert((err as Error).message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setMetadata(null);
    setFileBytes(null);
    setResultBlob(null);
    setOutputFileName('');
    setProgress(0);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title={lang === 'es' ? 'Editor y Limpiador de Metadatos PDF' : 'PDF Metadata Editor & Sanitizer'}
        description={
          lang === 'es'
            ? 'Inspecciona, modifica o elimina irreversiblemente autor, título, software y fechas de tus archivos PDF para máxima privacidad.'
            : 'Inspect, edit, or irreversibly wipe Author, Title, Producer, and creation dates from PDF documents for complete privacy.'
        }
        category="pdf"
        categoryName={lang === 'es' ? 'Herramientas de PDF' : 'PDF Tools'}
        currentToolId="pdf-metadata"
      />

      <ProcessingOverlay
        isProcessing={isProcessing}
        progress={progress}
        statusText={lang === 'es' ? 'Procesando metadatos del documento PDF...' : 'Processing PDF document metadata...'}
      />

      {resultBlob && file ? (
        <ExportPanel
          resultBlob={resultBlob}
          fileName={outputFileName}
          fileType="pdf"
          originalSize={file.size}
          onReset={handleReset}
          suggestedTools={['pdf-redact', 'pdf-protect', 'pdf-compress']}
        />
      ) : !file ? (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            onFileSelect={handleFileSelect}
            acceptedFormats={['application/pdf', '.pdf']}
            title={lang === 'es' ? 'Arrastra un PDF para inspeccionar sus metadatos' : 'Drop a PDF to inspect its metadata'}
            subtitle={lang === 'es' ? '100% privado en tu navegador • Ningún dato sale de tu equipo' : '100% private in browser • Zero server uploads'}
            icon="pdf"
          />
        </div>
      ) : (
        <div className="glass-panel rounded-2xl sm:rounded-3xl p-6 sm:p-8 border border-zinc-800 shadow-2xl space-y-6">
          <div className="flex items-center justify-between p-4 bg-zinc-950/80 rounded-2xl border border-zinc-850">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-400 flex items-center justify-center font-bold">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-white text-sm truncate max-w-xs sm:max-w-md">{file.name}</h3>
                <p className="text-xs text-zinc-400">
                  {metadata?.pageCount} {lang === 'es' ? 'páginas' : 'pages'} • {(file.size / 1024).toFixed(1)} KB
                </p>
              </div>
            </div>
            <button
              onClick={handleReset}
              className="text-xs text-zinc-400 hover:text-white px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {lang === 'es' ? 'Cambiar PDF' : 'Change PDF'}
            </button>
          </div>

          {/* Form Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-zinc-400 block mb-1.5">
                {lang === 'es' ? 'Título del Documento' : 'Document Title'}
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Informe Trimestral 2026"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:border-rose-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-zinc-400 block mb-1.5">
                {lang === 'es' ? 'Autor' : 'Author'}
              </label>
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="e.g. Sandy Echevarria"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:border-rose-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-zinc-400 block mb-1.5">
                {lang === 'es' ? 'Asunto / Tema' : 'Subject'}
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Finanzas"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:border-rose-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-zinc-400 block mb-1.5">
                {lang === 'es' ? 'Palabras Clave (separadas por coma)' : 'Keywords (comma-separated)'}
              </label>
              <input
                type="text"
                value={keywords}
                onChange={(e) => setKeywords(e.target.value)}
                placeholder="e.g. reporte, 2026, privado"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:border-rose-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-zinc-400 block mb-1.5">
                {lang === 'es' ? 'Aplicación Creadora (Creator)' : 'Creator Application'}
              </label>
              <input
                type="text"
                value={creator}
                onChange={(e) => setCreator(e.target.value)}
                placeholder="e.g. Microsoft Word / UniConverter"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:border-rose-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-zinc-400 block mb-1.5">
                {lang === 'es' ? 'Productor PDF (Producer)' : 'PDF Producer'}
              </label>
              <input
                type="text"
                value={producer}
                onChange={(e) => setProducer(e.target.value)}
                placeholder="e.g. Adobe PDF Library"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:border-rose-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-zinc-850">
            <button
              onClick={handleScrubMetadata}
              className="w-full sm:w-auto px-5 py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-rose-400 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer touch-manipulation min-h-[44px]"
            >
              <Trash2 className="w-4 h-4" />
              {lang === 'es' ? 'Eliminar Todos los Metadatos' : 'Scrub All Metadata'}
            </button>

            <button
              onClick={handleSaveMetadata}
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-gradient-to-r from-rose-500 to-red-600 hover:from-rose-400 hover:to-red-500 text-white font-bold text-sm shadow-lg shadow-rose-500/25 flex items-center justify-center gap-2 cursor-pointer touch-manipulation min-h-[48px]"
            >
              <Save className="w-4 h-4" />
              {lang === 'es' ? 'Guardar Cambios en PDF' : 'Save Changes to PDF'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
