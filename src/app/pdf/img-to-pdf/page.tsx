'use client';

import { useI18n } from '@/lib/i18n/context';
import React, { useState, useRef } from 'react';
import { Image, Plus, Trash2, ArrowUp, ArrowDown, FileText, RotateCcw } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { imagesToPdf, ImageToPdfItem } from '@/lib/pdf/pdf-engine';
import { notifyFailure, notifyHint } from '@/lib/ui/notify';

export default function ImagesToPdfPage() {
  const { lang } = useI18n();
  const L = (es: string, en: string) => (lang === 'es' ? es : en);
  const [images, setImages] = useState<ImageToPdfItem[]>([]);
  const [pageSize, setPageSize] = useState<'a4' | 'letter' | 'fit'>('a4');
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [margin, setMargin] = useState<number>(20);

  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFilesAdded = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    setIsProcessing(true);

    const newItems: ImageToPdfItem[] = [...images];
    const files = Array.from(e.target.files);

    for (const f of files) {
      const dataUrl = await readFileAsDataUrl(f);
      newItems.push({
        dataUrl,
        name: f.name,
      });
    }

    setImages(newItems);
    setIsProcessing(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const readFileAsDataUrl = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target?.result as string);
      reader.readAsDataURL(file);
    });
  };

  const moveImage = (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= images.length) return;
    const copy = [...images];
    const item = copy.splice(index, 1)[0];
    copy.splice(targetIdx, 0, item);
    setImages(copy);
  };

  const removeImage = (index: number) => {
    setImages(images.filter((_, i) => i !== index));
  };

  const handleConvert = async () => {
    if (images.length === 0) {
      notifyHint('Añade al menos una imagen.', 'Add at least one image.');
      return;
    }
    setIsProcessing(true);

    try {
      const pdfBytes = await imagesToPdf(images, {
        pageSize,
        orientation,
        margin,
      });
      const blob = new Blob([pdfBytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' });
      setResultBlob(blob);
    } catch (err: unknown) {
      notifyFailure('No se pudo generar el PDF.', 'Could not create the PDF.', err);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title="Imágenes a Documento PDF"
        description="Convierte fotografías JPG, PNG y WebP en un único archivo PDF ordenado con formato A4 o Carta."
        category="pdf"
        categoryName="Herramientas de PDF"
        currentToolId="pdf-img-to-pdf"
      />

      <ProcessingOverlay isProcessing={isProcessing} progress={80} statusText={L('Incrustando imágenes y formateando páginas...', 'Placing images on pages...')} />

      {resultBlob ? (
        <ExportPanel
          resultBlob={resultBlob}
          fileName="imagenes_convertidas.pdf"
          fileType="pdf"
          onReset={() => {
            setImages([]);
            setResultBlob(null);
          }}
          suggestedTools={['pdf-page-numbers', 'pdf-watermark', 'pdf-protect']}
        />
      ) : (
        <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-zinc-800 shadow-2xl space-y-6">
          <input
            type="file"
            multiple
            ref={fileInputRef}
            onChange={handleFilesAdded}
            accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
            className="hidden"
          />

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-4 border-b border-zinc-800">
            <div>
              <h3 className="font-bold text-white text-base">{L(`Imágenes seleccionadas (${images.length})`, `Selected images (${images.length})`)}</h3>
              <p className="text-xs text-zinc-400">{L('Cada imagen se colocará en una página de tu documento', 'Each image goes on its own page')}</p>
            </div>

            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs flex items-center gap-2 cursor-pointer shadow-md"
            >
              <Plus className="w-4 h-4" />
              {L('Añadir más fotos', 'Add images')}
            </button>
          </div>

          {images.length === 0 ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="py-16 border-2 border-dashed border-zinc-800 hover:border-rose-500/50 rounded-2xl flex flex-col items-center justify-center cursor-pointer transition-colors"
            >
              <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400 mb-3">
                <Image className="w-6 h-6" />
              </div>
              <p className="font-bold text-white text-sm mb-1">{L('Arrastra o haz clic para subir fotos (JPG, PNG, WebP)', 'Drop or click to add images (JPG, PNG, WebP)')}</p>
              <p className="text-xs text-zinc-500">{L('Convierte álbumes de fotos o recibos escaneados en PDF', 'Turn photos or scanned receipts into a PDF')}</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {images.map((img, idx) => (
                <div
                  key={idx}
                  className="group relative rounded-2xl overflow-hidden bg-zinc-900 border border-zinc-800 p-2 flex flex-col items-center"
                >
                  <div className="w-full h-32 rounded-xl overflow-hidden bg-black mb-2 flex items-center justify-center">
                    <img src={img.dataUrl} alt={img.name} className="h-full w-auto object-contain" />
                  </div>
                  <span className="text-[11px] font-mono text-zinc-300 truncate w-full text-center">
                    {idx + 1}. {img.name}
                  </span>

                  {/* Actions overlay */}
                  <div className="flex items-center gap-1 mt-2">
                    <button
                      onClick={() => moveImage(idx, 'up')}
                      disabled={idx === 0}
                      className="p-1 rounded-md bg-zinc-800 text-zinc-300 hover:text-white disabled:opacity-20"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => moveImage(idx, 'down')}
                      disabled={idx === images.length - 1}
                      className="p-1 rounded-md bg-zinc-800 text-zinc-300 hover:text-white disabled:opacity-20"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => removeImage(idx)}
                      className="p-1 rounded-md bg-zinc-800 text-red-400 hover:text-red-300 ml-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Configuration deck */}
          {images.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 bg-zinc-950/80 rounded-2xl border border-zinc-850">
              <div>
                <label className="text-xs text-zinc-400 block mb-1">{L('Tamaño de hoja:', 'Page size:')}</label>
                <select
                  value={pageSize}
                  onChange={(e) => setPageSize(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white focus:outline-none"
                >
                  <option value="a4">{L('A4 (Estándar)', 'A4')}</option>
                  <option value="letter">{L('Carta (US Letter)', 'US Letter')}</option>
                  <option value="fit">{L('Ajustar al tamaño de la foto', 'Fit to image')}</option>
                </select>
              </div>

              <div>
                <label className="text-xs text-zinc-400 block mb-1">{L('Orientación:', 'Orientation:')}</label>
                <select
                  value={orientation}
                  onChange={(e) => setOrientation(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white focus:outline-none"
                >
                  <option value="portrait">{L('Vertical (Retrato)', 'Portrait')}</option>
                  <option value="landscape">{L('Horizontal (Apaisado)', 'Landscape')}</option>
                </select>
              </div>

              <div>
                <label className="text-xs text-zinc-400 block mb-1">{L('Márgenes de página:', 'Margins:')}</label>
                <select
                  value={margin}
                  onChange={(e) => setMargin(parseInt(e.target.value, 10))}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white focus:outline-none"
                >
                  <option value={0}>{L('Sin margen (A sangre)', 'None')}</option>
                  <option value={15}>{L('Margen Pequeño (15px)', 'Small (15px)')}</option>
                  <option value={30}>{L('Margen Grande (30px)', 'Large (30px)')}</option>
                </select>
              </div>
            </div>
          )}

          {images.length > 0 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
              <button
                onClick={() => setImages([])}
                className="w-full sm:w-auto px-5 py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-800 text-sm font-medium transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                {L('Vaciar Lista', 'Clear list')}
              </button>

              <button
                onClick={handleConvert}
                className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-lg flex items-center justify-center gap-2 cursor-pointer"
              >
                <FileText className="w-4 h-4" />
                {L(`Crear Documento PDF (${images.length} fotos)`, `Create PDF (${images.length} images)`)}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
