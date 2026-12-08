'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Globe,
  Sparkles,
  Download,
  Copy,
  Check,
  Smartphone,
  Layers,
  Settings2,
  RotateCcw,
  Lock,
} from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { useI18n } from '@/lib/i18n/context';
import {
  generateFaviconZip,
  generateHtmlSnippet,
} from '@/lib/converters/favicon-engine';
import { notify } from '@/lib/ui/notify';

export default function FaviconGeneratorPage() {
  const { lang } = useI18n();

  const [file, setFile] = useState<File | null>(null);
  const [sourceImageUrl, setSourceImageUrl] = useState<string | null>(null);
  const [imgElement, setImgElement] = useState<HTMLImageElement | null>(null);

  // Settings
  const [appName, setAppName] = useState<string>('My Application');
  const [themeColor, setThemeColor] = useState<string>('#0d9488');
  const [paddingPct, setPaddingPct] = useState<number>(5);
  const [hasBackground, setHasBackground] = useState<boolean>(false);
  const [bgColor, setBgColor] = useState<string>('#ffffff');
  const [roundedCorners, setRoundedCorners] = useState<boolean>(false);

  // State
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [copiedSnippet, setCopiedSnippet] = useState<boolean>(false);
  const [result, setResult] = useState<{
    zipBlob: Blob;
    previewIcons: { name: string; size: number; url: string; blob: Blob }[];
  } | null>(null);

  const handleFileSelect = (selectedFile: File) => {
    setFile(selectedFile);
    const url = URL.createObjectURL(selectedFile);
    setSourceImageUrl(url);
    setResult(null);

    const img = new Image();
    img.src = url;
    img.onload = () => {
      setImgElement(img);
    };
  };

  const handleGenerate = async () => {
    if (!imgElement) return;
    setIsGenerating(true);

    try {
      const pack = await generateFaviconZip(
        imgElement,
        appName,
        themeColor,
        paddingPct,
        roundedCorners,
        hasBackground ? bgColor : undefined
      );
      setResult(pack);
    } catch (err: unknown) {
      console.error(err);
      notify.error(lang === 'es' ? 'Error al generar el pack de favicons.' : 'Error generating favicon pack.');
    } finally {
      setIsGenerating(false);
    }
  };

  useEffect(() => {
    if (imgElement) {
      handleGenerate();
    }
  }, [imgElement, appName, themeColor, paddingPct, hasBackground, bgColor, roundedCorners]);

  const copySnippet = () => {
    const snippet = generateHtmlSnippet(themeColor);
    navigator.clipboard.writeText(snippet);
    setCopiedSnippet(true);
    setTimeout(() => setCopiedSnippet(false), 2000);
  };

  const handleReset = () => {
    if (sourceImageUrl) URL.revokeObjectURL(sourceImageUrl);
    result?.previewIcons.forEach((i) => URL.revokeObjectURL(i.url));
    setFile(null);
    setSourceImageUrl(null);
    setImgElement(null);
    setResult(null);
  };

  const favicon32 = result?.previewIcons.find((i) => i.name === 'favicon-32x32.png')?.url || sourceImageUrl;

  return (
    <div className="max-w-5xl mx-auto space-y-6 px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <ToolHeader
        title={lang === 'es' ? 'Generador de Favicon y App Icons' : 'Favicon & App Icon Pack Generator'}
        description={
          lang === 'es'
            ? 'Convierte cualquier imagen o logo en el pack completo para web, iOS, Android y PWA (16px a 512px, favicon.ico y manifest.json) en un solo ZIP.'
            : 'Convert any image or logo into a complete icon pack for Web, iOS, Android, and PWA (16px to 512px, favicon.ico & manifest.json) in one ZIP.'
        }
        category="converters"
        categoryName={lang === 'es' ? 'Conversores' : 'Converters'}
        currentToolId="favicon-generator"
      />

      <ProcessingOverlay
        isProcessing={isGenerating}
        progress={75}
        statusText={lang === 'es' ? 'Generando iconos y empaquetando ZIP...' : 'Generating icons & packaging ZIP...'}
      />

      {!sourceImageUrl ? (
        <SmartDropzone
          acceptedFormats={['image/*', '.png', '.jpg', '.jpeg', '.webp', '.svg']}
          onFileSelect={handleFileSelect}
          title={lang === 'es' ? 'Arrastra tu logo o imagen aquí' : 'Drop your logo or icon here'}
          subtitle={
            lang === 'es'
              ? 'Soporta PNG, SVG, JPG, WebP. Resolución recomendada de al menos 512x512.'
              : 'Supports PNG, SVG, JPG, WebP. Recommended 512x512 or higher.'
          }
          icon="universal"
        />
      ) : (
        <div className="space-y-6">
          {/* Top Live Browser Tab Mockup */}
          <div className="p-4 rounded-3xl bg-zinc-900/90 border border-zinc-800 shadow-2xl">
            <div className="text-xs font-semibold text-zinc-400 mb-3 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-zinc-300">
                <Globe className="w-4 h-4 text-teal-400" />
                <span>{lang === 'es' ? 'Vista previa en pestaña del navegador' : 'Browser Tab Live Preview'}</span>
              </span>
              <span className="text-[11px] text-zinc-500 font-mono">100% Client-Side Render</span>
            </div>

            {/* Browser Window Mockup */}
            <div className="rounded-2xl overflow-hidden border border-zinc-700 bg-zinc-950 shadow-lg">
              {/* Tab Bar */}
              <div className="bg-zinc-900 px-4 py-2 flex items-center gap-3 border-b border-zinc-800">
                <div className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
                  <div className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
                </div>

                {/* Simulated Tab */}
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-t-xl bg-zinc-950 border-t border-x border-zinc-700 text-xs text-zinc-200 max-w-xs truncate shadow-sm">
                  {favicon32 && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={favicon32} alt="Favicon" className="w-4 h-4 rounded-sm object-contain" />
                  )}
                  <span className="font-medium truncate">{appName || 'My Application'}</span>
                  <span className="text-zinc-600 ml-auto hover:text-zinc-400">×</span>
                </div>
              </div>

              {/* URL bar mockup */}
              <div className="p-2.5 bg-zinc-950 flex items-center justify-center">
                <div className="w-full max-w-md py-1 px-3 rounded-lg bg-zinc-900 border border-zinc-800 text-[11px] font-mono text-zinc-400 flex items-center gap-2">
                  <Lock className="h-3 w-3 text-emerald-500" />
                  <span>https://yourwebsite.com</span>
                </div>
              </div>
            </div>
          </div>

          {/* Settings Customization Bar */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                <Settings2 className="w-4 h-4 text-teal-400" />
                <span>{lang === 'es' ? 'Datos de la Aplicación' : 'App Metadata'}</span>
              </h3>

              <div className="space-y-1">
                <label className="block text-xs text-zinc-400">{lang === 'es' ? 'Nombre de la App' : 'App Name'}</label>
                <input
                  type="text"
                  value={appName}
                  onChange={(e) => setAppName(e.target.value)}
                  className="w-full p-2 rounded-xl bg-zinc-800 border border-zinc-700 text-xs text-white focus:outline-none focus:border-teal-400"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs text-zinc-400">{lang === 'es' ? 'Theme Color' : 'Theme Color'}</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={themeColor}
                    onChange={(e) => setThemeColor(e.target.value)}
                    className="w-10 h-8 rounded-lg bg-zinc-800 border border-zinc-700 cursor-pointer p-0.5"
                  />
                  <input
                    type="text"
                    value={themeColor}
                    onChange={(e) => setThemeColor(e.target.value)}
                    className="flex-1 p-1.5 rounded-lg bg-zinc-800 border border-zinc-700 text-xs font-mono text-zinc-200"
                  />
                </div>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-teal-400" />
                <span>{lang === 'es' ? 'Margen y Silueta' : 'Padding & Shape'}</span>
              </h3>

              <div className="space-y-1">
                <label className="block text-xs text-zinc-400">
                  {lang === 'es' ? 'Margen Interno' : 'Inner Padding'} ({paddingPct}%)
                </label>
                <input
                  type="range"
                  min={0}
                  max={25}
                  value={paddingPct}
                  onChange={(e) => setPaddingPct(parseInt(e.target.value))}
                  className="w-full accent-teal-400"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer pt-2">
                <input
                  type="checkbox"
                  checked={roundedCorners}
                  onChange={(e) => setRoundedCorners(e.target.checked)}
                  className="w-4 h-4 rounded text-teal-500 accent-teal-400"
                />
                <span>{lang === 'es' ? 'Bordes redondeados (Squircle)' : 'Rounded corners (Squircle)'}</span>
              </label>
            </div>

            <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                <Smartphone className="w-4 h-4 text-teal-400" />
                <span>{lang === 'es' ? 'Color de Fondo' : 'Background Fill'}</span>
              </h3>

              <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasBackground}
                  onChange={(e) => setHasBackground(e.target.checked)}
                  className="w-4 h-4 rounded text-teal-500 accent-teal-400"
                />
                <span>{lang === 'es' ? 'Rellenar fondo sólido' : 'Fill solid background'}</span>
              </label>

              {hasBackground && (
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="color"
                    value={bgColor}
                    onChange={(e) => setBgColor(e.target.value)}
                    className="w-10 h-8 rounded-lg bg-zinc-800 border border-zinc-700 cursor-pointer p-0.5"
                  />
                  <input
                    type="text"
                    value={bgColor}
                    onChange={(e) => setBgColor(e.target.value)}
                    className="flex-1 p-1.5 rounded-lg bg-zinc-800 border border-zinc-700 text-xs font-mono text-zinc-200"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Generated Icons Grid */}
          {result && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold text-zinc-400">
                <span className="flex items-center gap-1.5 text-zinc-300">
                  <Sparkles className="w-4 h-4 text-teal-400" />
                  <span>{lang === 'es' ? 'Iconos Generados en el Pack' : 'Generated Icon Pack Grid'} ({result.previewIcons.length} archivos)</span>
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3">
                {result.previewIcons.map((icon) => (
                  <div
                    key={icon.name}
                    className="p-3 rounded-2xl bg-zinc-900 border border-zinc-800 flex flex-col items-center justify-center text-center gap-2 hover:border-zinc-700 transition-all"
                  >
                    <div className="w-16 h-16 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-center p-1.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={icon.url}
                        alt={icon.name}
                        className="max-w-full max-h-full object-contain"
                      />
                    </div>
                    <div className="w-full">
                      <div className="text-[11px] font-bold text-zinc-200 truncate">{icon.name}</div>
                      <div className="text-[10px] text-teal-400 font-mono">{icon.size}x{icon.size}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* HTML Code Snippet Bar */}
          <div className="p-4 rounded-2xl bg-zinc-900/90 border border-zinc-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-zinc-300">
                {lang === 'es' ? 'Código HTML para tu etiqueta <head>' : 'HTML snippet for your <head>'}
              </span>
              <button
                type="button"
                onClick={copySnippet}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-teal-300 text-xs font-semibold transition-all border border-zinc-700"
              >
                {copiedSnippet ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedSnippet ? (lang === 'es' ? '¡Copiado!' : 'Copied!') : (lang === 'es' ? 'Copiar HTML' : 'Copy HTML')}</span>
              </button>
            </div>
            <pre className="p-3 rounded-xl bg-zinc-950 border border-zinc-800 text-[11px] font-mono text-zinc-300 overflow-x-auto leading-relaxed">
              {generateHtmlSnippet(themeColor)}
            </pre>
          </div>

          {/* Action Export Bar */}
          {result && (
            <ExportPanel
              resultBlob={result.zipBlob}
              fileName="favicon_pack.zip"
              fileType="archive"
              onReset={handleReset}
              suggestedTools={['image-crop', 'image-compressor', 'photo-filters']}
            />
          )}
        </div>
      )}
    </div>
  );
}
