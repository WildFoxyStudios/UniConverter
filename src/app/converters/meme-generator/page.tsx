'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, Download, Type, Image as ImageIcon, MessageSquare, Newspaper, CheckCircle2 } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { useI18n } from '@/lib/i18n/context';

interface MemeTemplate {
  name: string;
  nameEs: string;
  url: string;
}

const createSvgTemplate = (title: string, sub: string, bg1: string, bg2: string) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">
    <defs>
      <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${bg1}" />
        <stop offset="100%" stop-color="${bg2}" />
      </linearGradient>
    </defs>
    <rect width="800" height="600" fill="url(#g)" />
    <rect x="24" y="24" width="752" height="552" rx="20" fill="none" stroke="rgba(255,255,255,0.15)" stroke-width="4" stroke-dasharray="10 10" />
    <circle cx="400" cy="220" r="48" fill="rgba(255,255,255,0.1)" />
    <text x="400" y="235" font-family="system-ui, -apple-system, sans-serif" font-weight="900" font-size="40" fill="#ffffff" text-anchor="middle">⚡</text>
    <text x="400" y="320" font-family="Impact, Arial Black, sans-serif" font-weight="900" font-size="46" fill="#ffffff" text-anchor="middle" letter-spacing="1">${title}</text>
    <text x="400" y="375" font-family="system-ui, -apple-system, sans-serif" font-weight="600" font-size="20" fill="rgba(255,255,255,0.7)" text-anchor="middle">${sub}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

const TEMPLATES: MemeTemplate[] = [
  {
    name: 'Approval vs Disapproval',
    nameEs: 'Comparativa Aprobación',
    url: createSvgTemplate('CUANDO EL CÓDIGO', 'COMPILA A LA PRIMERA', '#18181b', '#27272a'),
  },
  {
    name: 'The Dilemma',
    nameEs: 'El Gran Dilema',
    url: createSvgTemplate('DECISIONES DIFÍCILES', 'ELIGE CON SABIDURÍA', '#09090b', '#1e1b4b'),
  },
  {
    name: 'Critical Alert',
    nameEs: 'Alerta Crítica',
    url: createSvgTemplate('EN PRODUCCIÓN UN VIERNES', 'TODO BAJO CONTROL', '#450a0a', '#18181b'),
  },
  {
    name: 'Neon Cyberpunk',
    nameEs: 'Neón Cyberpunk',
    url: createSvgTemplate('NIVEL SUPERIOR', 'MODO EXPERTO ACTIVADO', '#022c22', '#0f172a'),
  },
];

type MemeStyle = 'classic' | 'tweet' | 'breaking';

export default function MemeGeneratorPage() {
  const { lang } = useI18n();
  const [file, setFile] = useState<File | null>(null);
  const [imgSrc, setImgSrc] = useState<string>(TEMPLATES[0].url);

  const [memeStyle, setMemeStyle] = useState<MemeStyle>('classic');
  const [topText, setTopText] = useState<string>('CUANDO EL CÓDIGO');
  const [bottomText, setBottomText] = useState<string>('COMPILA A LA PRIMERA');
  const [authorName, setAuthorName] = useState<string>('UniConverter Dev');
  const [authorHandle, setAuthorHandle] = useState<string>('@uniconverter');

  const [fontSize, setFontSize] = useState<number>(38);
  const [textColor, setTextColor] = useState<string>('#FFFFFF');
  const [strokeColor, setStrokeColor] = useState<string>('#000000');
  const [allCaps, setAllCaps] = useState<boolean>(true);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageObjRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    if (file) {
      const url = URL.createObjectURL(file);
      setImgSrc(url);
      return () => URL.revokeObjectURL(url);
    }
  }, [file]);

  const drawMeme = () => {
    const canvas = canvasRef.current;
    const img = imageObjRef.current;
    if (!canvas || !img || !img.complete || img.naturalWidth === 0) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const imgW = img.naturalWidth;
    const imgH = img.naturalHeight;

    if (memeStyle === 'classic') {
      canvas.width = imgW;
      canvas.height = imgH;
      ctx.drawImage(img, 0, 0);

      const scale = canvas.width / 600;
      const computedFontSize = Math.round(fontSize * scale);
      ctx.font = `900 ${computedFontSize}px Impact, "Arial Black", sans-serif`;
      ctx.fillStyle = textColor;
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = Math.max(3, Math.round(computedFontSize / 8));
      ctx.lineJoin = 'round';
      ctx.textAlign = 'center';

      const drawCenteredText = (text: string, y: number) => {
        const processedText = allCaps ? text.toUpperCase() : text;
        const maxWidth = canvas.width * 0.92;
        const words = processedText.split(' ');
        const lines: string[] = [];
        let currentLine = '';

        for (const word of words) {
          const testLine = currentLine ? `${currentLine} ${word}` : word;
          const width = ctx.measureText(testLine).width;
          if (width > maxWidth && currentLine) {
            lines.push(currentLine);
            currentLine = word;
          } else {
            currentLine = testLine;
          }
        }
        if (currentLine) lines.push(currentLine);

        const lineHeight = computedFontSize * 1.15;
        lines.forEach((line, idx) => {
          const lineY = y + idx * lineHeight;
          ctx.strokeText(line, canvas.width / 2, lineY);
          ctx.fillText(line, canvas.width / 2, lineY);
        });
      };

      if (topText.trim()) {
        drawCenteredText(topText, computedFontSize * 1.1);
      }
      if (bottomText.trim()) {
        const linesEstimate = Math.ceil(ctx.measureText(bottomText).width / (canvas.width * 0.92));
        const bottomY = canvas.height - linesEstimate * computedFontSize * 1.15 + computedFontSize * 0.8;
        drawCenteredText(bottomText, bottomY);
      }
    } else if (memeStyle === 'tweet') {
      // Modern Tweet Card: Header box with avatar, name, handle, verified badge, and tweet text
      const headerH = Math.max(140, Math.round(imgH * 0.28));
      canvas.width = imgW;
      canvas.height = imgH + headerH;

      // Dark card background
      ctx.fillStyle = '#09090b';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw avatar circle
      const avatarR = Math.round(headerH * 0.18);
      const avatarX = Math.round(imgW * 0.05) + avatarR;
      const avatarY = Math.round(headerH * 0.32);
      ctx.fillStyle = '#6366f1';
      ctx.beginPath();
      ctx.arc(avatarX, avatarY, avatarR, 0, Math.PI * 2);
      ctx.fill();

      // Avatar letter
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold ${Math.round(avatarR * 1.1)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(authorName.charAt(0).toUpperCase() || 'U', avatarX, avatarY);

      // Author Name & Handle
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.font = `bold ${Math.round(avatarR * 0.85)}px system-ui, sans-serif`;
      ctx.fillStyle = '#ffffff';
      const textLeft = avatarX + avatarR + 14;
      ctx.fillText(authorName, textLeft, avatarY - 2);

      // Verified badge (blue check)
      const nameWidth = ctx.measureText(authorName).width;
      ctx.fillStyle = '#38bdf8';
      ctx.font = `bold ${Math.round(avatarR * 0.75)}px system-ui, sans-serif`;
      ctx.fillText('✓', textLeft + nameWidth + 6, avatarY - 2);

      // Handle
      ctx.font = `normal ${Math.round(avatarR * 0.7)}px system-ui, sans-serif`;
      ctx.fillStyle = '#a1a1aa';
      ctx.fillText(authorHandle, textLeft, avatarY + Math.round(avatarR * 0.75));

      // Tweet Body Text (topText)
      ctx.fillStyle = '#f4f4f5';
      const bodyFontSize = Math.round(headerH * 0.16);
      ctx.font = `500 ${bodyFontSize}px system-ui, -apple-system, sans-serif`;
      const tweetY = avatarY + avatarR + Math.round(headerH * 0.12);
      const maxTweetW = imgW * 0.9;
      const tweetWords = (topText || 'Universal meme template').split(' ');
      let currentTweetLine = '';
      let tweetLineIdx = 0;
      const tweetLineH = bodyFontSize * 1.35;

      for (const word of tweetWords) {
        const testLine = currentTweetLine ? `${currentTweetLine} ${word}` : word;
        if (ctx.measureText(testLine).width > maxTweetW && currentTweetLine) {
          ctx.fillText(currentTweetLine, Math.round(imgW * 0.05), tweetY + tweetLineIdx * tweetLineH);
          currentTweetLine = word;
          tweetLineIdx++;
        } else {
          currentTweetLine = testLine;
        }
      }
      if (currentTweetLine) {
        ctx.fillText(currentTweetLine, Math.round(imgW * 0.05), tweetY + tweetLineIdx * tweetLineH);
      }

      // Draw media image below header
      ctx.drawImage(img, 0, headerH);
    } else if (memeStyle === 'breaking') {
      // Breaking news banner
      canvas.width = imgW;
      canvas.height = imgH;
      ctx.drawImage(img, 0, 0);

      const bannerH = Math.max(70, Math.round(imgH * 0.15));
      const bannerY = imgH - bannerH;

      // Red background
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(0, bannerY, imgW, bannerH);

      // Yellow tag
      const tagW = Math.round(imgW * 0.28);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(0, bannerY, tagW, bannerH);

      // Tag text
      ctx.fillStyle = '#000000';
      ctx.font = `900 ${Math.round(bannerH * 0.4)}px Impact, "Arial Black", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(lang === 'es' ? 'ÚLTIMA HORA' : 'BREAKING NEWS', tagW / 2, bannerY + bannerH / 2);

      // Headline ticker
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold ${Math.round(bannerH * 0.38)}px system-ui, sans-serif`;
      ctx.textAlign = 'left';
      const headlineText = bottomText || topText || 'UniConverter Live Update';
      ctx.fillText(headlineText, tagW + 16, bannerY + bannerH / 2);
    }
  };

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imageObjRef.current = img;
      drawMeme();
    };
    img.src = imgSrc;
  }, [imgSrc, topText, bottomText, authorName, authorHandle, fontSize, textColor, strokeColor, allCaps, memeStyle, lang]);

  const handleDownload = () => {
    if (!canvasRef.current) return;
    const url = canvasRef.current.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `uniconverter_meme_${Date.now()}.png`;
    a.click();
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title={lang === 'es' ? 'Generador de Memes' : 'Meme Generator'}
        description={
          lang === 'es'
            ? 'Crea memes con textos clásicos Impact, tarjetas estilo Tweet/X o cintillo de Última Hora sin conexión.'
            : 'Create hilarious memes with classic Impact typography, modern Tweet card layout, or Breaking News ticker.'
        }
        category="converters"
        categoryName={lang === 'es' ? 'Conversores' : 'Converters'}
        currentToolId="meme-generator"
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start animate-in fade-in duration-200">
        {/* Visual Meme Canvas */}
        <div className="lg:col-span-7 flex flex-col items-center">
          <div className="border border-zinc-700/80 rounded-3xl overflow-hidden bg-zinc-950 shadow-2xl p-2 max-w-full flex items-center justify-center">
            <canvas ref={canvasRef} className="max-h-[60vh] max-w-full object-contain rounded-2xl shadow-sm" />
          </div>

          {/* Quick Download Button */}
          <button
            onClick={handleDownload}
            className="mt-5 w-full sm:w-auto px-8 py-3 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-sm shadow-xl shadow-purple-600/25 flex items-center justify-center gap-2 cursor-pointer transition hover:scale-105"
          >
            <Download className="w-4 h-4" />
            <span>{lang === 'es' ? 'Descargar Meme (PNG)' : 'Download Meme (PNG)'}</span>
          </button>
        </div>

        {/* Meme Controls Sidebar */}
        <div className="lg:col-span-5 space-y-5 bg-zinc-900/60 border border-zinc-800 p-6 rounded-3xl backdrop-blur-xl">
          {/* Format / Style Selector */}
          <div>
            <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2 block">
              {lang === 'es' ? 'Formato del Meme' : 'Meme Format'}
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setMemeStyle('classic')}
                className={`p-2.5 rounded-xl border text-xs font-semibold flex flex-col items-center gap-1 transition ${
                  memeStyle === 'classic'
                    ? 'border-indigo-500 bg-indigo-600/20 text-white'
                    : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Type className="w-4 h-4 text-purple-400" />
                <span>{lang === 'es' ? 'Clásico Impact' : 'Classic Impact'}</span>
              </button>
              <button
                type="button"
                onClick={() => setMemeStyle('tweet')}
                className={`p-2.5 rounded-xl border text-xs font-semibold flex flex-col items-center gap-1 transition ${
                  memeStyle === 'tweet'
                    ? 'border-indigo-500 bg-indigo-600/20 text-white'
                    : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <MessageSquare className="w-4 h-4 text-sky-400" />
                <span>{lang === 'es' ? 'Tweet / Post' : 'Tweet Card'}</span>
              </button>
              <button
                type="button"
                onClick={() => setMemeStyle('breaking')}
                className={`p-2.5 rounded-xl border text-xs font-semibold flex flex-col items-center gap-1 transition ${
                  memeStyle === 'breaking'
                    ? 'border-indigo-500 bg-indigo-600/20 text-white'
                    : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Newspaper className="w-4 h-4 text-rose-400" />
                <span>{lang === 'es' ? 'Última Hora' : 'Breaking News'}</span>
              </button>
            </div>
          </div>

          {/* Conditional Controls based on Style */}
          {memeStyle === 'tweet' ? (
            <div className="space-y-3 p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] text-zinc-400 mb-1 block">
                    {lang === 'es' ? 'Nombre Autor' : 'Author Name'}
                  </label>
                  <input
                    type="text"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    className="w-full px-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-white text-xs font-medium focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-zinc-400 mb-1 block">
                    {lang === 'es' ? 'Usuario (@)' : 'Handle (@)'}
                  </label>
                  <input
                    type="text"
                    value={authorHandle}
                    onChange={(e) => setAuthorHandle(e.target.value)}
                    className="w-full px-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-white text-xs font-medium focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="text-[11px] text-zinc-400 mb-1 block">
                  {lang === 'es' ? 'Contenido del Tweet' : 'Tweet Body Text'}
                </label>
                <textarea
                  rows={2}
                  value={topText}
                  onChange={(e) => setTopText(e.target.value)}
                  placeholder="Escribe tu tweet..."
                  className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-white text-xs font-medium focus:border-indigo-500 focus:outline-none resize-none"
                />
              </div>
            </div>
          ) : (
            <>
              {/* Top Text Input */}
              <div>
                <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-1.5 block">
                  {memeStyle === 'breaking'
                    ? lang === 'es'
                      ? 'Subtítulo / Contexto'
                      : 'Context Line'
                    : lang === 'es'
                    ? 'Texto Superior'
                    : 'Top Text'}
                </label>
                <input
                  type="text"
                  value={topText}
                  onChange={(e) => setTopText(e.target.value)}
                  placeholder="TEXTO ARRIBA"
                  className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-sm font-bold focus:border-indigo-500 focus:outline-none"
                />
              </div>

              {/* Bottom Text Input */}
              <div>
                <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-1.5 block">
                  {memeStyle === 'breaking'
                    ? lang === 'es'
                      ? 'Titular de Última Hora'
                      : 'Breaking News Ticker'
                    : lang === 'es'
                    ? 'Texto Inferior'
                    : 'Bottom Text'}
                </label>
                <input
                  type="text"
                  value={bottomText}
                  onChange={(e) => setBottomText(e.target.value)}
                  placeholder="TEXTO ABAJO"
                  className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-sm font-bold focus:border-indigo-500 focus:outline-none"
                />
              </div>

              {/* Font Size & Colors */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-zinc-400">{lang === 'es' ? 'Tamaño Letra' : 'Font Size'}</span>
                    <span className="text-white font-mono">{fontSize}px</span>
                  </div>
                  <input
                    type="range"
                    min="20"
                    max="70"
                    value={fontSize}
                    onChange={(e) => setFontSize(Number(e.target.value))}
                    className="w-full accent-indigo-500 cursor-pointer"
                  />
                </div>

                <div>
                  <label className="text-xs text-zinc-400 mb-1 block">
                    {lang === 'es' ? 'Color de Texto' : 'Text Color'}
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={textColor}
                      onChange={(e) => setTextColor(e.target.value)}
                      className="w-8 h-8 rounded-lg border border-zinc-700 bg-transparent cursor-pointer"
                    />
                    <span className="text-xs font-mono text-zinc-300">{textColor}</span>
                  </div>
                </div>
              </div>

              {/* Uppercase toggle */}
              <div className="flex items-center justify-between py-2 border-y border-zinc-800">
                <span className="text-xs text-zinc-300">
                  {lang === 'es' ? 'Forzar Mayúsculas (Estilo Clásico)' : 'Force All-Caps (Classic Style)'}
                </span>
                <input
                  type="checkbox"
                  checked={allCaps}
                  onChange={(e) => setAllCaps(e.target.checked)}
                  className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
                />
              </div>
            </>
          )}

          {/* Template choices or custom upload */}
          <div>
            <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2 block">
              {lang === 'es' ? 'Subir Imagen Propia o Elegir Plantilla' : 'Upload Image or Choose Template'}
            </label>

            <label className="flex items-center justify-center gap-2 p-3 rounded-xl bg-zinc-850 hover:bg-zinc-800 text-zinc-200 text-xs font-bold border border-zinc-700 transition cursor-pointer mb-3">
              <ImageIcon className="w-4 h-4 text-purple-400" />
              <span>{lang === 'es' ? 'Subir Foto desde mi Ordenador' : 'Upload from Computer'}</span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => e.target.files?.[0] && setFile(e.target.files[0])}
                className="hidden"
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              {TEMPLATES.map((tpl, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    setFile(null);
                    setImgSrc(tpl.url);
                  }}
                  className={`p-2 rounded-xl border text-[11px] font-semibold transition cursor-pointer truncate ${
                    imgSrc === tpl.url ? 'border-indigo-500 bg-indigo-600/20 text-white' : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {lang === 'es' ? tpl.nameEs : tpl.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
