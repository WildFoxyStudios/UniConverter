'use client';

import React, { useState, useRef } from 'react';
import { Eraser, Sparkles, RotateCcw, Plus, Trash2, CheckCircle2 } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { removeImageWatermark, InpaintMaskBox } from '@/lib/image/inpainting-engine';
import { useI18n } from '@/lib/i18n/context';

export default function WatermarkRemoverPage() {
  const { lang } = useI18n();
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');

  const [boxes, setBoxes] = useState<InpaintMaskBox[]>([
    { x: 0.72, y: 0.85, width: 0.25, height: 0.1 }, // Default watermark position (bottom right)
  ]);
  const [activeBoxIdx, setActiveBoxIdx] = useState<number>(0);

  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef<boolean>(false);
  const startPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const handleFileSelect = (selectedFile: File) => {
    setFile(selectedFile);
    const url = URL.createObjectURL(selectedFile);
    setPreviewUrl(url);
    setBoxes([
      { x: 0.72, y: 0.85, width: 0.25, height: 0.1 },
    ]);
  };

  const handleAddBox = () => {
    setBoxes((prev) => [
      ...prev,
      { x: 0.1, y: 0.1, width: 0.25, height: 0.1 },
    ]);
    setActiveBoxIdx(boxes.length);
  };

  const handleRemoveBox = (idx: number) => {
    setBoxes((prev) => prev.filter((_, i) => i !== idx));
    setActiveBoxIdx(Math.max(0, activeBoxIdx - 1));
  };

  const handleProcess = async () => {
    if (!file || boxes.length === 0) return;
    setIsProcessing(true);
    setProgress(20);

    try {
      setProgress(45);
      const cleanBlob = await removeImageWatermark(file, boxes, {
        radius: 4,
        iterations: 25,
      });
      setProgress(100);
      setResultBlob(cleanBlob);
    } catch (err: unknown) {
      alert((lang === 'es' ? 'Error al eliminar marca de agua: ' : 'Error removing watermark: ') + (err as Error).message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(null);
    setPreviewUrl('');
    setResultBlob(null);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <ToolHeader
        title={lang === 'es' ? 'Quitar Marca de Agua de Imagen' : 'Remove Watermark from Image'}
        description={
          lang === 'es'
            ? 'Borra marcas de agua, sellos, fechas y textos en fotos mediante inpainting y difusión de textura 100% en tu navegador.'
            : 'Erase watermarks, stamps, timestamps, and logos from photos using diffusion inpainting 100% in your browser.'
        }
        category="converters"
        categoryName={lang === 'es' ? 'Conversores' : 'Converters'}
        currentToolId="watermark-remover"
      />

      {resultBlob && file ? (
        <ExportPanel
          resultBlob={resultBlob}
          fileName={`${file.name.replace(/\.[^/.]+$/, '')}_clean.png`}
          fileType="image"
          originalSize={file.size}
          onReset={handleReset}
          suggestedTools={['image-compressor', 'image-crop', 'favicon-generator']}
        />
      ) : !file ? (
        <div className="max-w-2xl mx-auto">
          <SmartDropzone
            onFileSelect={handleFileSelect}
            acceptedFormats={['image/jpeg', 'image/png', 'image/webp', '.jpg', '.jpeg', '.png', '.webp']}
            title={lang === 'es' ? 'Arrastra una fotografía para borrar la marca de agua' : 'Drop a photo to erase watermark or logo'}
            subtitle={lang === 'es' ? 'Reconstrucción por difusión armónica sin distorsión' : 'Harmonic diffusion inpainting without distortion'}
            icon="universal"
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start animate-in fade-in duration-200">
          {/* Interactive Bounding Box Workspace */}
          <div className="lg:col-span-8 flex flex-col items-center">
            <div
              ref={containerRef}
              className="relative w-full border border-zinc-800 rounded-3xl overflow-hidden shadow-2xl bg-zinc-950 flex items-center justify-center p-2 select-none"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt={file.name}
                className="max-h-[60vh] max-w-full object-contain rounded-2xl pointer-events-none"
              />

              {/* Inpaint Target Bounding Boxes */}
              {boxes.map((box, idx) => (
                <div
                  key={idx}
                  onClick={() => setActiveBoxIdx(idx)}
                  className={`absolute border-2 rounded-lg cursor-move transition-colors flex items-center justify-center ${
                    activeBoxIdx === idx
                      ? 'border-rose-500 bg-rose-500/25 shadow-lg shadow-rose-500/30'
                      : 'border-amber-400 bg-amber-400/20'
                  }`}
                  style={{
                    left: `${box.x * 100}%`,
                    top: `${box.y * 100}%`,
                    width: `${box.width * 100}%`,
                    height: `${box.height * 100}%`,
                  }}
                >
                  <span className="text-[10px] font-bold text-white bg-black/70 px-1.5 py-0.5 rounded shadow">
                    #{idx + 1} {lang === 'es' ? 'Marca' : 'Target'}
                  </span>
                </div>
              ))}
            </div>
            <p className="text-xs text-zinc-500 mt-2 text-center">
              {lang === 'es'
                ? 'Ajusta la posición y tamaño de la caja para cubrir exactamente la marca de agua o logo.'
                : 'Adjust position and size to cover the exact watermark or logo region.'}
            </p>
          </div>

          {/* Controls Panel */}
          <div className="lg:col-span-4 space-y-4 bg-zinc-900/80 border border-zinc-800 p-6 rounded-3xl backdrop-blur-xl">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                {lang === 'es' ? 'Zonas a Eliminar' : 'Inpaint Targets'}
              </label>
              <button
                type="button"
                onClick={handleAddBox}
                className="text-xs font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-1 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{lang === 'es' ? 'Añadir Zona' : 'Add Region'}</span>
              </button>
            </div>

            {/* List of active boxes */}
            <div className="space-y-2">
              {boxes.map((box, idx) => (
                <div
                  key={idx}
                  onClick={() => setActiveBoxIdx(idx)}
                  className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition ${
                    activeBoxIdx === idx
                      ? 'border-rose-500/80 bg-rose-500/10 text-white'
                      : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <span className="text-xs font-bold">
                    {lang === 'es' ? `Zona #${idx + 1}` : `Target #${idx + 1}`}
                  </span>
                  {boxes.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveBox(idx);
                      }}
                      className="p-1 text-zinc-500 hover:text-rose-400 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* Selected Box Sliders */}
            {boxes[activeBoxIdx] && (
              <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-850 space-y-3">
                <span className="text-xs text-zinc-400 font-semibold block">
                  {lang === 'es' ? `Ajustar Zona #${activeBoxIdx + 1}` : `Adjust Target #${activeBoxIdx + 1}`}
                </span>

                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-zinc-500">{lang === 'es' ? 'Posición X (Horizontal)' : 'Position X'}</span>
                    <span className="text-zinc-300 font-mono">{Math.round(boxes[activeBoxIdx].x * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="90"
                    value={Math.round(boxes[activeBoxIdx].x * 100)}
                    onChange={(e) => {
                      const val = Number(e.target.value) / 100;
                      setBoxes((prev) =>
                        prev.map((b, i) => (i === activeBoxIdx ? { ...b, x: val } : b))
                      );
                    }}
                    className="w-full accent-rose-500 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-zinc-500">{lang === 'es' ? 'Posición Y (Vertical)' : 'Position Y'}</span>
                    <span className="text-zinc-300 font-mono">{Math.round(boxes[activeBoxIdx].y * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="90"
                    value={Math.round(boxes[activeBoxIdx].y * 100)}
                    onChange={(e) => {
                      const val = Number(e.target.value) / 100;
                      setBoxes((prev) =>
                        prev.map((b, i) => (i === activeBoxIdx ? { ...b, y: val } : b))
                      );
                    }}
                    className="w-full accent-rose-500 cursor-pointer"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div>
                    <span className="text-[10px] text-zinc-500 block mb-1">{lang === 'es' ? 'Ancho' : 'Width'}</span>
                    <input
                      type="range"
                      min="5"
                      max="50"
                      value={Math.round(boxes[activeBoxIdx].width * 100)}
                      onChange={(e) => {
                        const val = Number(e.target.value) / 100;
                        setBoxes((prev) =>
                          prev.map((b, i) => (i === activeBoxIdx ? { ...b, width: val } : b))
                        );
                      }}
                      className="w-full accent-rose-500 cursor-pointer"
                    />
                  </div>

                  <div>
                    <span className="text-[10px] text-zinc-500 block mb-1">{lang === 'es' ? 'Alto' : 'Height'}</span>
                    <input
                      type="range"
                      min="3"
                      max="40"
                      value={Math.round(boxes[activeBoxIdx].height * 100)}
                      onChange={(e) => {
                        const val = Number(e.target.value) / 100;
                        setBoxes((prev) =>
                          prev.map((b, i) => (i === activeBoxIdx ? { ...b, height: val } : b))
                        );
                      }}
                      className="w-full accent-rose-500 cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="pt-2 border-t border-zinc-800 flex gap-2">
              <button
                type="button"
                onClick={handleReset}
                className="px-4 py-3 rounded-2xl border border-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-800 text-xs font-bold transition cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={handleProcess}
                disabled={isProcessing}
                className="flex-1 py-3.5 px-6 rounded-2xl bg-gradient-to-r from-rose-600 via-pink-600 to-indigo-600 hover:from-rose-500 hover:to-pink-500 text-white font-bold text-xs shadow-xl shadow-rose-600/25 flex items-center justify-center gap-2 cursor-pointer transition hover:scale-[1.02]"
              >
                <Eraser className="w-4 h-4" />
                <span>{lang === 'es' ? 'Borrar Marca de Agua' : 'Inpaint & Erase'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <ProcessingOverlay isProcessing={isProcessing} progress={progress} />
    </div>
  );
}
