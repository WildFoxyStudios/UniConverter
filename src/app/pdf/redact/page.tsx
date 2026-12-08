'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  ShieldAlert,
  EyeOff,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Undo2,
  Sparkles,
  Download,
  FileText,
  RotateCcw,
  Square,
} from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { useI18n } from '@/lib/i18n/context';
import { RedactionBox, applyRedactionsToPdf } from '@/lib/pdf/pdf-redact-engine';
import { notify } from '@/lib/ui/notify';

interface RenderedPage {
  pageNumber: number;
  dataUrl: string;
  width: number;
  height: number;
}

export default function PdfRedactPage() {
  const { lang } = useI18n();

  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState<RenderedPage[]>([]);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [isLoadingPages, setIsLoadingPages] = useState<boolean>(false);
  const [loadingProgress, setLoadingProgress] = useState<number>(0);

  // Redaction boxes across pages
  const [redactions, setRedactions] = useState<RedactionBox[]>([]);
  const [selectedStyle, setSelectedStyle] = useState<'black' | 'white' | 'stamp'>('black');
  const [stampText, setStampText] = useState<string>(lang === 'es' ? '[CONFIDENCIAL]' : '[REDACTED]');

  // Drag selection state
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [dragCurrent, setDragCurrent] = useState<{ x: number; y: number } | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Export state
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const [outputFileName, setOutputFileName] = useState<string>('');

  const handleFileSelect = async (selectedFile: File) => {
    setFile(selectedFile);
    setPages([]);
    setRedactions([]);
    setResultBlob(null);
    setCurrentPage(1);
    setIsLoadingPages(true);
    setLoadingProgress(10);

    try {
      const buffer = await selectedFile.arrayBuffer();
      const pdfjs = await import('pdfjs-dist');
      pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

      const loadingTask = pdfjs.getDocument({ data: new Uint8Array(buffer) });
      const pdf = await loadingTask.promise;
      const numPages = pdf.numPages;

      const rendered: RenderedPage[] = [];

      for (let i = 1; i <= numPages; i++) {
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale: 1.5 });

        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext('2d');

        if (ctx) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await (page.render({ canvasContext: ctx, viewport } as any) as any).promise;

          rendered.push({
            pageNumber: i,
            dataUrl: canvas.toDataURL('image/jpeg', 0.92),
            width: viewport.width,
            height: viewport.height,
          });
        }

        setLoadingProgress(10 + Math.round((i / numPages) * 80));
      }

      setPages(rendered);
    } catch (err: unknown) {
      console.error(err);
      notify.error(lang === 'es' ? 'Error al abrir el PDF: ' + (err as Error).message : 'Error opening PDF: ' + (err as Error).message);
    } finally {
      setIsLoadingPages(false);
    }
  };

  // Pointer drag to draw redaction box
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    const y = Math.max(0, Math.min(rect.height, e.clientY - rect.top));

    setDragStart({ x, y });
    setDragCurrent({ x, y });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStart || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    const y = Math.max(0, Math.min(rect.height, e.clientY - rect.top));

    setDragCurrent({ x, y });
  };

  const handlePointerUp = () => {
    if (!dragStart || !dragCurrent || !containerRef.current) {
      setDragStart(null);
      setDragCurrent(null);
      return;
    }

    const rect = containerRef.current.getBoundingClientRect();
    const minX = Math.min(dragStart.x, dragCurrent.x);
    const minY = Math.min(dragStart.y, dragCurrent.y);
    const width = Math.abs(dragCurrent.x - dragStart.x);
    const height = Math.abs(dragCurrent.y - dragStart.y);

    // Only add if user dragged more than a tiny click
    if (width > 8 && height > 8) {
      const xPct = (minX / rect.width) * 100;
      const yPct = (minY / rect.height) * 100;
      const widthPct = (width / rect.width) * 100;
      const heightPct = (height / rect.height) * 100;

      const newBox: RedactionBox = {
        id: `redact-${Date.now()}-${Math.random()}`,
        pageNumber: currentPage,
        xPct,
        yPct,
        widthPct,
        heightPct,
        style: selectedStyle,
        stampText: selectedStyle === 'stamp' ? stampText : undefined,
      };

      setRedactions((prev) => [...prev, newBox]);
    }

    setDragStart(null);
    setDragCurrent(null);
  };

  const removeRedaction = (id: string) => {
    setRedactions((prev) => prev.filter((r) => r.id !== id));
  };

  const undoLastRedaction = () => {
    setRedactions((prev) => prev.slice(0, -1));
  };

  const clearCurrentPageRedactions = () => {
    setRedactions((prev) => prev.filter((r) => r.pageNumber !== currentPage));
  };

  const handleExport = async () => {
    if (!file || redactions.length === 0) return;
    setIsExporting(true);

    try {
      const buffer = await file.arrayBuffer();
      const redactedBytes = await applyRedactionsToPdf(buffer, redactions);
      const blob = new Blob([redactedBytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' });
      setResultBlob(blob);
      setOutputFileName(`${file.name.replace(/\.[^/.]+$/, '')}_redacted.pdf`);
    } catch (err: unknown) {
      console.error(err);
      notify.error(lang === 'es' ? 'Error al anonimizar el PDF: ' + (err as Error).message : 'Error redacting PDF: ' + (err as Error).message);
    } finally {
      setIsExporting(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setPages([]);
    setRedactions([]);
    setResultBlob(null);
    setCurrentPage(1);
  };

  const activePage = pages.find((p) => p.pageNumber === currentPage);
  const currentPageRedactions = redactions.filter((r) => r.pageNumber === currentPage);

  // Calculate live drag preview rectangle
  let dragRect: { x: number; y: number; w: number; h: number } | null = null;
  if (dragStart && dragCurrent) {
    dragRect = {
      x: Math.min(dragStart.x, dragCurrent.x),
      y: Math.min(dragStart.y, dragCurrent.y),
      w: Math.abs(dragCurrent.x - dragStart.x),
      h: Math.abs(dragCurrent.y - dragStart.y),
    };
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <ToolHeader
        title={lang === 'es' ? 'Anonimizador y Censor de PDF' : 'PDF Redaction Studio'}
        description={
          lang === 'es'
            ? 'Censura y elimina irreversiblemente nombres, firmas o datos sensibles de cualquier documento PDF directamente en tu navegador.'
            : 'Irreversibly redact, blackout, or mask sensitive text, signatures, or confidential data from PDF files client-side.'
        }
        category="pdf"
        categoryName={lang === 'es' ? 'Herramientas de PDF' : 'PDF Tools'}
        currentToolId="pdf-redact"
      />

      <ProcessingOverlay
        isProcessing={isLoadingPages}
        progress={loadingProgress}
        statusText={
          lang === 'es'
            ? `Cargando páginas del PDF (${loadingProgress}%)...`
            : `Loading PDF pages (${loadingProgress}%)...`
        }
      />

      <ProcessingOverlay
        isProcessing={isExporting}
        progress={85}
        statusText={
          lang === 'es'
            ? 'Aplicando censura irreversible y generando PDF...'
            : 'Applying irreversible redactions & exporting PDF...'
        }
      />

      {!file ? (
        <SmartDropzone
          acceptedFormats={['application/pdf', '.pdf']}
          onFileSelect={handleFileSelect}
          title={lang === 'es' ? 'Arrastra un documento PDF' : 'Drop a PDF document here'}
          subtitle={
            lang === 'es'
              ? 'Privacidad absoluta: los datos confidenciales nunca salen de tu ordenador.'
              : '100% private: sensitive documents never leave your machine.'
          }
          icon="pdf"
        />
      ) : (
        <div className="space-y-6">
          {/* Top Control Bar: Style & Tools */}
          <div className="p-4 rounded-3xl bg-zinc-900 border border-zinc-800 flex flex-wrap items-center justify-between gap-4 shadow-xl">
            {/* Style Selector */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                {lang === 'es' ? 'Estilo:' : 'Mode:'}
              </span>

              <div className="flex items-center gap-1.5 p-1 bg-zinc-950 border border-zinc-800 rounded-xl">
                <button
                  type="button"
                  onClick={() => setSelectedStyle('black')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    selectedStyle === 'black'
                      ? 'bg-zinc-800 text-white shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <div className="w-3 h-3 bg-black border border-zinc-600 rounded-xs" />
                  <span>{lang === 'es' ? 'Caja Negra' : 'Blackout'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedStyle('white')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    selectedStyle === 'white'
                      ? 'bg-zinc-800 text-white shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <div className="w-3 h-3 bg-white rounded-xs" />
                  <span>{lang === 'es' ? 'Blanqueado' : 'Whiteout'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedStyle('stamp')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    selectedStyle === 'stamp'
                      ? 'bg-teal-500 text-zinc-950 shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <EyeOff className="w-3 h-3" />
                  <span>{lang === 'es' ? 'Sello Censurado' : 'Stamp Box'}</span>
                </button>
              </div>

              {selectedStyle === 'stamp' && (
                <input
                  type="text"
                  value={stampText}
                  onChange={(e) => setStampText(e.target.value)}
                  className="px-2.5 py-1 text-xs bg-zinc-800 border border-zinc-700 rounded-lg text-white font-mono"
                  placeholder="[REDACTED]"
                />
              )}
            </div>

            {/* Actions & Redaction Stats */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-teal-500/10 border border-teal-500/30 text-teal-300">
                {redactions.length} {lang === 'es' ? 'censuras' : 'redactions'}
              </span>

              <button
                type="button"
                onClick={undoLastRedaction}
                disabled={redactions.length === 0}
                className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 text-zinc-300 transition-colors"
                title={lang === 'es' ? 'Deshacer última' : 'Undo last'}
              >
                <Undo2 className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={clearCurrentPageRedactions}
                disabled={currentPageRedactions.length === 0}
                className="p-2 rounded-xl bg-zinc-800 hover:bg-rose-500/20 disabled:opacity-40 text-rose-400 transition-colors"
                title={lang === 'es' ? 'Borrar en esta página' : 'Clear current page'}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Page Navigation & Interactive Redaction Canvas Area */}
          <div className="p-4 rounded-3xl bg-zinc-950/80 border border-zinc-800 shadow-2xl flex flex-col items-center">
            {/* Page Selector Bar */}
            <div className="flex items-center justify-between w-full max-w-2xl mb-4 px-2">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage <= 1}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-xs font-semibold text-zinc-300 disabled:opacity-30"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>{lang === 'es' ? 'Anterior' : 'Previous'}</span>
              </button>

              <span className="text-xs font-bold text-zinc-300">
                {lang === 'es' ? 'Página' : 'Page'} {currentPage} / {pages.length}
              </span>

              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(pages.length, p + 1))}
                disabled={currentPage >= pages.length}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-xs font-semibold text-zinc-300 disabled:opacity-30"
              >
                <span>{lang === 'es' ? 'Siguiente' : 'Next'}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Instruction tooltip */}
            <div className="text-[11px] text-zinc-400 mb-3 flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 text-teal-400" />
              <span>
                {lang === 'es'
                  ? 'Haz clic y arrastra con el ratón sobre cualquier texto o zona que desees tachar.'
                  : 'Click and drag over any sensitive text or area to blackout.'}
              </span>
            </div>

            {/* Interactive Document Page Container */}
            {activePage && (
              <div
                ref={containerRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                className="relative max-w-2xl w-full border border-zinc-700/80 shadow-2xl rounded-xl overflow-hidden cursor-crosshair select-none bg-white touch-none"
              >
                {/* Rendered PDF Page Image */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={activePage.dataUrl}
                  alt={`Page ${currentPage}`}
                  className="w-full h-auto pointer-events-none block"
                />

                {/* Permanent Redaction Rectangles for Current Page */}
                {currentPageRedactions.map((red) => (
                  <div
                    key={red.id}
                    className={`absolute flex items-center justify-center transition-all group ${
                      red.style === 'white'
                        ? 'bg-white border border-zinc-200 shadow-xs'
                        : 'bg-black text-white'
                    }`}
                    style={{
                      left: `${red.xPct}%`,
                      top: `${red.yPct}%`,
                      width: `${red.widthPct}%`,
                      height: `${red.heightPct}%`,
                    }}
                  >
                    {red.style === 'stamp' && (
                      <span className="text-[10px] font-mono font-bold tracking-wider px-1 text-center truncate pointer-events-none text-white">
                        {red.stampText || '[REDACTED]'}
                      </span>
                    )}

                    {/* Delete hover button */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeRedaction(red.id);
                      }}
                      className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-rose-600 text-white text-[10px] font-bold opacity-0 group-hover:opacity-100 flex items-center justify-center shadow-lg transition-opacity"
                    >
                      ×
                    </button>
                  </div>
                ))}

                {/* Live Active Dragging Box Preview */}
                {dragRect && (
                  <div
                    className="absolute border-2 border-teal-400 bg-teal-500/30 pointer-events-none shadow-md"
                    style={{
                      left: `${dragRect.x}px`,
                      top: `${dragRect.y}px`,
                      width: `${dragRect.w}px`,
                      height: `${dragRect.h}px`,
                    }}
                  />
                )}
              </div>
            )}
          </div>

          {/* Action Bar */}
          <div className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={handleReset}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold transition-all"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{lang === 'es' ? 'Cambiar PDF' : 'Change PDF'}</span>
            </button>

            <button
              type="button"
              onClick={handleExport}
              disabled={redactions.length === 0}
              className="flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-xl disabled:opacity-40 transition-all"
            >
              <ShieldAlert className="w-5 h-5" />
              <span>{lang === 'es' ? 'Aplicar Censura y Guardar PDF' : 'Apply Redactions & Save PDF'}</span>
            </button>
          </div>

          {/* Export Panel */}
          {resultBlob && (
            <ExportPanel
              resultBlob={resultBlob}
              fileName={outputFileName}
              fileType="pdf"
              onReset={handleReset}
              suggestedTools={['pdf-merge', 'pdf-split', 'pdf-watermark']}
            />
          )}
        </div>
      )}
    </div>
  );
}
