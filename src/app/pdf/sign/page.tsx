'use client';

import React, { useState, useRef, useEffect } from 'react';
import { PenTool, Upload, Type, Download, Check, Sparkles, FileText, Trash2 } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { signPdfWithImage, signPdfWithText } from '@/lib/pdf/pdf-sign-engine';
import { useI18n } from '@/lib/i18n/context';
import { PDFDocument } from 'pdf-lib';

type SignMode = 'draw' | 'upload' | 'type';

export default function SignPdfPage() {
  const { lang } = useI18n();
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<number>(1);
  const [selectedPage, setSelectedPage] = useState<number>(1);
  const [pageScope, setPageScope] = useState<'single' | 'all' | 'last'>('single');
  const [includeDate, setIncludeDate] = useState<boolean>(false);
  const [dateText, setDateText] = useState<string>(
    new Date().toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' })
  );

  // Signature Input Mode
  const [signMode, setSignMode] = useState<SignMode>('draw');
  const [typedName, setTypedName] = useState<string>('Sandy Echevarria');
  const [uploadedSigUrl, setUploadedSigUrl] = useState<string | null>(null);

  // Position on page (PDF points, default A4 595 x 842)
  const [sigX, setSigX] = useState<number>(350);
  const [sigY, setSigY] = useState<number>(100);
  const [sigWidth, setSigWidth] = useState<number>(180);
  const [sigHeight, setSigHeight] = useState<number>(60);

  // Drawing Canvas
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState<boolean>(false);
  const [hasDrawn, setHasDrawn] = useState<boolean>(false);

  // Processing & Export
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const [outputFileName, setOutputFileName] = useState<string>('');

  useEffect(() => {
    if (!file) {
      setPageCount(1);
      setResultBlob(null);
      return;
    }

    const countPages = async () => {
      try {
        const buffer = await file.arrayBuffer();
        const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
        setPageCount(doc.getPageCount());
      } catch (err) {
        console.error(err);
      }
    };
    countPages();
  }, [file]);

  // Drawing logic
  const startDrawing = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    setIsDrawing(true);
    setHasDrawn(true);
    const rect = canvas.getBoundingClientRect();
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
  };

  const draw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawn(false);
  };

  const handleUploadSignature = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const url = URL.createObjectURL(f);
    setUploadedSigUrl(url);
  };

  const handleSignPdf = async () => {
    if (!file) return;
    setIsProcessing(true);

    try {
      const pdfBytes = await file.arrayBuffer();
      const pagesToSign =
        pageScope === 'all'
          ? Array.from({ length: pageCount }, (_, i) => i + 1)
          : pageScope === 'last'
          ? [pageCount]
          : [selectedPage];

      let currentPdfBytes: ArrayBuffer = pdfBytes;
      let pngBytes: ArrayBuffer | null = null;

      if (signMode === 'draw') {
        if (!canvasRef.current || !hasDrawn) {
          alert(lang === 'es' ? 'Por favor dibuja tu firma antes de estampar' : 'Please draw your signature first');
          setIsProcessing(false);
          return;
        }
        const pngDataUrl = canvasRef.current.toDataURL('image/png');
        pngBytes = await fetch(pngDataUrl).then((r) => r.arrayBuffer());
      } else if (signMode === 'upload') {
        if (!uploadedSigUrl) {
          alert(lang === 'es' ? 'Por favor sube una imagen de firma' : 'Please upload a signature image');
          setIsProcessing(false);
          return;
        }
        const img = new Image();
        await new Promise((res) => {
          img.onload = res;
          img.src = uploadedSigUrl;
        });
        const c = document.createElement('canvas');
        c.width = img.width;
        c.height = img.height;
        const ctx = c.getContext('2d');
        ctx?.drawImage(img, 0, 0);
        const pngDataUrl = c.toDataURL('image/png');
        pngBytes = await fetch(pngDataUrl).then((r) => r.arrayBuffer());
      }

      for (const pNum of pagesToSign) {
        if (signMode === 'type') {
          const res = await signPdfWithText(currentPdfBytes, typedName, {
            pageNumber: pNum,
            x: sigX,
            y: sigY,
            width: sigWidth,
            height: sigHeight,
          });
          currentPdfBytes = res.buffer as ArrayBuffer;
        } else if (pngBytes) {
          const res = await signPdfWithImage(currentPdfBytes, pngBytes, {
            pageNumber: pNum,
            x: sigX,
            y: sigY,
            width: sigWidth,
            height: sigHeight,
          });
          currentPdfBytes = res.buffer as ArrayBuffer;
        }

        if (includeDate) {
          const dateRes = await signPdfWithText(currentPdfBytes, `Fecha: ${dateText}`, {
            pageNumber: pNum,
            x: sigX,
            y: Math.max(10, sigY - 20),
            width: sigWidth,
            height: 16,
          });
          currentPdfBytes = dateRes.buffer as ArrayBuffer;
        }
      }

      const signedBlob = new Blob([currentPdfBytes as BlobPart], { type: 'application/pdf' });
      setResultBlob(signedBlob);
      const base = file.name.replace(/\.[^/.]+$/, '');
      setOutputFileName(`${base}_signed.pdf`);
    } catch (err) {
      console.error(err);
      alert(lang === 'es' ? 'Error al firmar PDF: ' + (err as Error).message : 'Failed to sign PDF: ' + (err as Error).message);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title={lang === 'es' ? 'Firmar Documento PDF' : 'Sign PDF Document'}
        description={
          lang === 'es'
            ? 'Dibuja tu firma, sube una rúbrica o escribe tu nombre para estamparlo en cualquier página del PDF con total validez y privacidad.'
            : 'Draw your signature, upload a stamp, or type your name to sign any PDF page with complete privacy.'
        }
        category="pdf"
        categoryName="PDF"
        currentToolId="pdf-sign"
      />

      <ProcessingOverlay isProcessing={isProcessing} progress={65} />

      {!file && (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            acceptedFormats={['application/pdf', '.pdf']}
            onFileSelect={(f) => setFile(Array.isArray(f) ? f[0] : f)}
            title={lang === 'es' ? 'Selecciona o arrastra el documento PDF a firmar' : 'Select or drop the PDF document to sign'}
          />
        </div>
      )}

      {file && !resultBlob && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start animate-in fade-in duration-200">
          {/* Signature Creation Canvas / Options */}
          <div className="lg:col-span-6 space-y-5 bg-zinc-900/60 border border-zinc-800 p-6 rounded-3xl backdrop-blur-xl">
            <span className="text-xs font-bold text-zinc-300 uppercase tracking-wider block">
              {lang === 'es' ? '1. Método de Firma' : '1. Signature Method'}
            </span>

            {/* Mode selection pills */}
            <div className="flex gap-2 p-1 bg-zinc-950 rounded-2xl border border-zinc-800">
              <button
                onClick={() => setSignMode('draw')}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  signMode === 'draw' ? 'bg-rose-600 text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <PenTool className="w-3.5 h-3.5" />
                <span>{lang === 'es' ? 'Dibujar' : 'Draw'}</span>
              </button>
              <button
                onClick={() => setSignMode('type')}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  signMode === 'type' ? 'bg-rose-600 text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Type className="w-3.5 h-3.5" />
                <span>{lang === 'es' ? 'Escribir' : 'Type'}</span>
              </button>
              <button
                onClick={() => setSignMode('upload')}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  signMode === 'upload' ? 'bg-rose-600 text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{lang === 'es' ? 'Subir Imagen' : 'Upload'}</span>
              </button>
            </div>

            {/* Draw mode */}
            {signMode === 'draw' && (
              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs text-zinc-400">
                  <span>{lang === 'es' ? 'Firma con el ratón o touchpad:' : 'Sign with mouse or touchpad:'}</span>
                  <button
                    onClick={clearCanvas}
                    className="flex items-center gap-1 text-rose-400 hover:text-rose-300 transition cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>{lang === 'es' ? 'Borrar' : 'Clear'}</span>
                  </button>
                </div>

                <div className="bg-white rounded-2xl p-1 shadow-inner border border-zinc-700">
                  <canvas
                    ref={canvasRef}
                    width={400}
                    height={160}
                    onPointerDown={startDrawing}
                    onPointerMove={draw}
                    onPointerUp={stopDrawing}
                    className="w-full h-36 touch-none cursor-crosshair rounded-xl"
                  />
                </div>
              </div>
            )}

            {/* Type mode */}
            {signMode === 'type' && (
              <div>
                <label className="text-xs text-zinc-400 mb-1 block">
                  {lang === 'es' ? 'Escribe tu nombre completo:' : 'Type full name:'}
                </label>
                <input
                  type="text"
                  value={typedName}
                  onChange={(e) => setTypedName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-base focus:border-rose-500 focus:outline-none"
                />

                <div className="mt-3 p-4 bg-white rounded-2xl text-center border border-zinc-700">
                  <span className="font-serif italic text-3xl text-zinc-900 tracking-wide">
                    {typedName || 'Firma'}
                  </span>
                </div>
              </div>
            )}

            {/* Upload mode */}
            {signMode === 'upload' && (
              <div>
                <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-zinc-700 rounded-2xl bg-zinc-950/60 hover:bg-zinc-850/50 transition cursor-pointer">
                  <Upload className="w-8 h-8 text-rose-400 mb-2" />
                  <span className="text-xs font-bold text-white mb-1">
                    {lang === 'es' ? 'Sube tu rúbrica o firma (PNG transparente)' : 'Upload signature (transparent PNG)'}
                  </span>
                  <input type="file" accept="image/png,image/jpeg" onChange={handleUploadSignature} className="hidden" />
                </label>

                {uploadedSigUrl && (
                  <div className="mt-3 p-3 bg-white rounded-2xl flex items-center justify-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={uploadedSigUrl} alt="Signature" className="max-h-20 object-contain" />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Placement Settings & Execution */}
          <div className="lg:col-span-6 space-y-5 bg-zinc-900/60 border border-zinc-800 p-6 rounded-3xl backdrop-blur-xl">
            <span className="text-xs font-bold text-zinc-300 uppercase tracking-wider block">
              {lang === 'es' ? '2. Ubicación en el Documento' : '2. Signature Placement'}
            </span>

            {/* Page selection & Scope */}
            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-zinc-400 mb-1.5 block">
                  {lang === 'es' ? 'Alcance de las páginas a firmar:' : 'Pages to sign:'}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setPageScope('single')}
                    className={`py-2 px-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                      pageScope === 'single' ? 'bg-rose-500 text-white' : 'bg-zinc-950 text-zinc-400 border border-zinc-800'
                    }`}
                  >
                    {lang === 'es' ? 'Página actual' : 'Single page'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPageScope('all')}
                    className={`py-2 px-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                      pageScope === 'all' ? 'bg-rose-500 text-white' : 'bg-zinc-950 text-zinc-400 border border-zinc-800'
                    }`}
                  >
                    {lang === 'es' ? 'Todas (1..N)' : 'All pages'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPageScope('last')}
                    className={`py-2 px-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                      pageScope === 'last' ? 'bg-rose-500 text-white' : 'bg-zinc-950 text-zinc-400 border border-zinc-800'
                    }`}
                  >
                    {lang === 'es' ? 'Última pág.' : 'Last page'}
                  </button>
                </div>
              </div>

              {pageScope === 'single' && (
                <div>
                  <label className="text-xs font-semibold text-zinc-400 mb-1.5 block">
                    {lang === 'es' ? 'Seleccionar página:' : 'Select page:'}
                  </label>
                  <select
                    value={selectedPage}
                    onChange={(e) => setSelectedPage(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-sm focus:border-rose-500 focus:outline-none"
                  >
                    {Array.from({ length: pageCount }).map((_, i) => (
                      <option key={i + 1} value={i + 1}>
                        {lang === 'es' ? `Página ${i + 1} de ${pageCount}` : `Page ${i + 1} of ${pageCount}`}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Date stamp control */}
              <div className="p-3 bg-zinc-950/80 rounded-2xl border border-zinc-800 space-y-2">
                <label className="flex items-center gap-2.5 text-xs text-zinc-300 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeDate}
                    onChange={(e) => setIncludeDate(e.target.checked)}
                    className="accent-rose-500 rounded"
                  />
                  {lang === 'es' ? 'Añadir sello con fecha debajo de la firma' : 'Add date stamp below signature'}
                </label>
                {includeDate && (
                  <input
                    type="text"
                    value={dateText}
                    onChange={(e) => setDateText(e.target.value)}
                    className="w-full px-3 py-1.5 bg-zinc-900 border border-zinc-750 rounded-xl text-xs text-white font-mono"
                    placeholder="DD/MM/AAAA"
                  />
                )}
              </div>
            </div>

            {/* Position coordinate sliders */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-zinc-400">Posición X</span>
                  <span className="text-white font-mono">{sigX} pt</span>
                </div>
                <input
                  type="range"
                  min="20"
                  max="450"
                  value={sigX}
                  onChange={(e) => setSigX(Number(e.target.value))}
                  className="w-full accent-rose-500 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-zinc-400">Posición Y</span>
                  <span className="text-white font-mono">{sigY} pt</span>
                </div>
                <input
                  type="range"
                  min="20"
                  max="750"
                  value={sigY}
                  onChange={(e) => setSigY(Number(e.target.value))}
                  className="w-full accent-rose-500 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-zinc-400">{lang === 'es' ? 'Ancho' : 'Width'}</span>
                  <span className="text-white font-mono">{sigWidth} pt</span>
                </div>
                <input
                  type="range"
                  min="80"
                  max="300"
                  value={sigWidth}
                  onChange={(e) => setSigWidth(Number(e.target.value))}
                  className="w-full accent-rose-500 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-zinc-400">{lang === 'es' ? 'Alto' : 'Height'}</span>
                  <span className="text-white font-mono">{sigHeight} pt</span>
                </div>
                <input
                  type="range"
                  min="30"
                  max="140"
                  value={sigHeight}
                  onChange={(e) => setSigHeight(Number(e.target.value))}
                  className="w-full accent-rose-500 cursor-pointer"
                />
              </div>
            </div>

            {/* Submit Action */}
            <button
              onClick={handleSignPdf}
              className="w-full mt-4 py-3.5 px-4 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-bold text-sm shadow-xl shadow-rose-600/25 flex items-center justify-center gap-2 cursor-pointer transition hover:scale-[1.01]"
            >
              <PenTool className="w-4 h-4" />
              <span>{lang === 'es' ? 'Estampar Firma y Generar PDF' : 'Stamp Signature & Download PDF'}</span>
            </button>
          </div>
        </div>
      )}

      {resultBlob && (
        <ExportPanel
          resultBlob={resultBlob}
          fileName={outputFileName}
          fileType="pdf"
          onReset={() => {
            setFile(null);
            setResultBlob(null);
            clearCanvas();
          }}
          suggestedTools={['pdf-merge', 'pdf-compress', 'pdf-protect']}
        />
      )}
    </div>
  );
}
