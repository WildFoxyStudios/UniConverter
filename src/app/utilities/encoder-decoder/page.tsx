'use client';

import React, { useState, useEffect } from 'react';
import {
  Code2,
  Copy,
  Check,
  ArrowRightLeft,
  Trash2,
  Download,
  Key,
  ShieldCheck,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { useI18n } from '@/lib/i18n/context';
import {
  CodecMode,
  processEncode,
  processDecode,
  decodeJwt,
  JwtDecoded,
} from '@/lib/utilities/encoder-engine';

export default function UniversalEncoderDecoderPage() {
  const { lang } = useI18n();

  const [mode, setMode] = useState<CodecMode>('base64');
  const [direction, setDirection] = useState<'encode' | 'decode'>('encode');
  const [inputText, setInputText] = useState<string>('Hello World! 🚀 UniConverter');
  const [outputText, setOutputText] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [jwtData, setJwtData] = useState<JwtDecoded | null>(null);

  // Conversion effect
  useEffect(() => {
    setErrorMsg(null);
    setJwtData(null);

    if (!inputText.trim()) {
      setOutputText('');
      return;
    }

    try {
      if (mode === 'jwt') {
        const decoded = decodeJwt(inputText);
        setJwtData(decoded);
        setOutputText(JSON.stringify(decoded.payload, null, 2));
      } else if (direction === 'encode') {
        setOutputText(processEncode(inputText, mode));
      } else {
        setOutputText(processDecode(inputText, mode));
      }
    } catch (err: unknown) {
      setErrorMsg((err as Error).message);
      setOutputText('');
    }
  }, [inputText, mode, direction]);

  const handleCopy = () => {
    if (!outputText) return;
    navigator.clipboard.writeText(outputText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSwap = () => {
    if (mode === 'jwt') return;
    setInputText(outputText);
    setDirection(direction === 'encode' ? 'decode' : 'encode');
  };

  const handleDownload = () => {
    if (!outputText) return;
    const blob = new Blob([outputText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${mode}_${direction}_result.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const loadSample = (sampleType: 'text' | 'jwt' | 'url' | 'html') => {
    if (sampleType === 'jwt') {
      setMode('jwt');
      setDirection('decode');
      setInputText(
        'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IlNhbmR5IEVjaGV2YXJyaWEiLCJyb2xlIjoiYWRtaW4iLCJpYXQiOjE1MTYyMzkwMjIsImV4cCI6MjAwMDAwMDAwMH0.3eWqWk7gXQ_3HbgqL78b4rC4rTf2zD3e2rW6mK-q4sQ'
      );
    } else if (sampleType === 'url') {
      setMode('url');
      setDirection('encode');
      setInputText('https://uniconverter.dev/search?q=free developer tools&lang=es#overview');
    } else if (sampleType === 'html') {
      setMode('html');
      setDirection('encode');
      setInputText('<div class="hero"><h1>¡Bienvenido a "UniConverter"! & enjoy & fun</h1></div>');
    } else {
      setMode('base64');
      setDirection('encode');
      setInputText('{"appName": "UniConverter", "privacy": "100% Client-Side", "version": "2.0"}');
    }
  };

  const MODES: { id: CodecMode; label: string; desc: string }[] = [
    { id: 'base64', label: 'Base64', desc: 'RFC 4648' },
    { id: 'base64url', label: 'Base64URL', desc: 'URL safe' },
    { id: 'url', label: 'URL / URI', desc: '%20 encoding' },
    { id: 'html', label: 'HTML Entities', desc: '&lt; &gt; &amp;' },
    { id: 'hex', label: 'Hexadecimal', desc: 'Hex Bytes' },
    { id: 'binary', label: 'Binary (8-bit)', desc: '01001000' },
    { id: 'jwt', label: 'JWT Inspector', desc: 'Token decoder' },
    { id: 'rot13', label: 'ROT13', desc: 'Caesar Cipher' },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-6 px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <ToolHeader
        title={lang === 'es' ? 'Codificador y Decodificador Universal' : 'Developer Universal Encoder / Decoder'}
        description={
          lang === 'es'
            ? 'Codifica, decodifica e inspecciona Base64, URL, Entidades HTML, Hexadecimal, Binario y JWT con seguridad y privacidad absoluta en tu navegador.'
            : 'Live bidirectional encoding, decoding, and inspection for Base64, URLs, HTML entities, Hex, Binary, and JSON Web Tokens.'
        }
        category="utilities"
        categoryName={lang === 'es' ? 'Utilidades' : 'Utilities'}
        currentToolId="encoder-decoder"
      />

      {/* Mode selection pills */}
      <div className="p-3 rounded-2xl bg-zinc-900 border border-zinc-800 shadow-xl overflow-x-auto">
        <div className="flex items-center gap-2 min-w-max">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setMode(m.id);
                if (m.id === 'jwt') setDirection('decode');
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex flex-col items-center gap-0.5 ${
                mode === m.id
                  ? 'bg-teal-500 text-zinc-950 shadow-md'
                  : 'bg-zinc-800/80 text-zinc-300 hover:text-white hover:bg-zinc-750'
              }`}
            >
              <span>{m.label}</span>
              <span className={`text-[10px] font-normal ${mode === m.id ? 'text-zinc-900' : 'text-zinc-500'}`}>
                {m.desc}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Action Bar: Encode vs Decode & Presets */}
      <div className="p-4 rounded-2xl bg-zinc-900/80 border border-zinc-800 flex flex-wrap items-center justify-between gap-4">
        {mode !== 'jwt' ? (
          <div className="flex items-center p-1 bg-zinc-950 border border-zinc-800 rounded-xl">
            <button
              type="button"
              onClick={() => setDirection('encode')}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                direction === 'encode' ? 'bg-zinc-800 text-teal-300 shadow' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {lang === 'es' ? 'Codificar (Encode)' : 'Encode'}
            </button>
            <button
              type="button"
              onClick={() => setDirection('decode')}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                direction === 'decode' ? 'bg-zinc-800 text-teal-300 shadow' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {lang === 'es' ? 'Decodificar (Decode)' : 'Decode'}
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-xs font-semibold text-teal-400">
            <Key className="w-4 h-4" />
            <span>{lang === 'es' ? 'Inspector de Token JWT (Cliente)' : 'JWT Inspector (100% Client-Side)'}</span>
          </div>
        )}

        {/* Quick Samples */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-zinc-400 font-semibold">{lang === 'es' ? 'Ejemplos:' : 'Samples:'}</span>
          <button
            type="button"
            onClick={() => loadSample('text')}
            className="px-2.5 py-1 text-[11px] rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-medium"
          >
            JSON
          </button>
          <button
            type="button"
            onClick={() => loadSample('url')}
            className="px-2.5 py-1 text-[11px] rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-medium"
          >
            URL
          </button>
          <button
            type="button"
            onClick={() => loadSample('jwt')}
            className="px-2.5 py-1 text-[11px] rounded-lg bg-zinc-800 hover:bg-zinc-700 text-teal-300 font-medium border border-teal-500/30"
          >
            JWT
          </button>
        </div>
      </div>

      {/* Main Dual Editor */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 relative">
        {/* Input Block */}
        <div className="p-4 rounded-3xl bg-zinc-900 border border-zinc-800 space-y-2 flex flex-col">
          <div className="flex items-center justify-between text-xs text-zinc-400 font-semibold">
            <span>{lang === 'es' ? 'Entrada (Texto original / crudo)' : 'Input (Raw content)'}</span>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono text-zinc-500">
                {inputText.length} chars • {new Blob([inputText]).size} B
              </span>
              <button
                type="button"
                onClick={() => setInputText('')}
                className="p-1 hover:text-rose-400 text-zinc-500 transition-colors"
                title={lang === 'es' ? 'Limpiar entrada' : 'Clear input'}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            rows={12}
            className="w-full flex-1 p-3 bg-zinc-950 border border-zinc-800 rounded-2xl text-xs font-mono text-zinc-100 focus:outline-none focus:border-teal-500 resize-none leading-relaxed"
            placeholder={
              mode === 'jwt'
                ? 'Pega un token JWT aquí (ey...)'
                : lang === 'es'
                ? 'Escribe o pega texto aquí...'
                : 'Type or paste text here...'
            }
          />
        </div>

        {/* Swap button floating in center on desktop */}
        {mode !== 'jwt' && (
          <button
            type="button"
            onClick={handleSwap}
            className="hidden lg:flex absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-zinc-800 border border-zinc-700 hover:bg-teal-500 hover:text-zinc-950 text-zinc-300 items-center justify-center shadow-2xl transition-all z-10"
            title={lang === 'es' ? 'Intercambiar entrada y salida' : 'Swap input & output'}
          >
            <ArrowRightLeft className="w-4 h-4" />
          </button>
        )}

        {/* Output Block */}
        <div className="p-4 rounded-3xl bg-zinc-900 border border-zinc-800 space-y-2 flex flex-col">
          <div className="flex items-center justify-between text-xs text-zinc-400 font-semibold">
            <span>{lang === 'es' ? 'Resultado Procesado' : 'Processed Output'}</span>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono text-zinc-500">
                {outputText.length} chars • {new Blob([outputText]).size} B
              </span>
              <button
                type="button"
                onClick={handleCopy}
                disabled={!outputText}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-teal-300 text-xs font-semibold disabled:opacity-40 transition-all border border-zinc-700/60"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? (lang === 'es' ? '¡Copiado!' : 'Copied!') : (lang === 'es' ? 'Copiar' : 'Copy')}</span>
              </button>
              <button
                type="button"
                onClick={handleDownload}
                disabled={!outputText}
                className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 disabled:opacity-40 transition-colors"
                title={lang === 'es' ? 'Descargar como archivo' : 'Download as file'}
              >
                <Download className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {errorMsg ? (
            <div className="flex-1 p-4 bg-rose-950/30 border border-rose-800/80 rounded-2xl flex flex-col items-center justify-center text-center gap-2 text-rose-300 text-xs">
              <AlertTriangle className="w-6 h-6 text-rose-400" />
              <span className="font-bold">{lang === 'es' ? 'Error al decodificar:' : 'Decoding error:'}</span>
              <span className="font-mono text-[11px]">{errorMsg}</span>
            </div>
          ) : (
            <textarea
              readOnly
              value={outputText}
              rows={12}
              className="w-full flex-1 p-3 bg-zinc-950 border border-zinc-800 rounded-2xl text-xs font-mono text-teal-300 focus:outline-none resize-none leading-relaxed"
              placeholder={lang === 'es' ? 'El resultado aparecerá aquí...' : 'Result will appear here...'}
            />
          )}
        </div>
      </div>

      {/* Special JWT Breakdown Card when in JWT mode */}
      {mode === 'jwt' && jwtData && (
        <div className="p-5 rounded-3xl bg-zinc-900 border border-zinc-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-3">
            <div className="flex items-center gap-2">
              <Key className="w-4 h-4 text-teal-400" />
              <span className="text-xs font-bold text-white uppercase tracking-wider">
                {lang === 'es' ? 'Detalles del Token JWT' : 'JWT Token Inspection'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {jwtData.isExpired ? (
                <span className="flex items-center gap-1 text-xs px-2.5 py-1 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 font-bold">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  {lang === 'es' ? 'Token Expirado' : 'Token Expired'}
                </span>
              ) : (
                <span className="flex items-center gap-1 text-xs px-2.5 py-1 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-bold">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {lang === 'es' ? 'Token Válido / Vigente' : 'Token Active'}
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {/* Header */}
            <div className="space-y-1.5">
              <span className="font-bold text-rose-400">HEADER (Algoritmo y Tipo)</span>
              <pre className="p-3 rounded-xl bg-zinc-950 border border-zinc-800 font-mono text-rose-300 overflow-x-auto">
                {JSON.stringify(jwtData.header, null, 2)}
              </pre>
            </div>

            {/* Payload */}
            <div className="space-y-1.5">
              <span className="font-bold text-purple-400">PAYLOAD (Datos y Claims)</span>
              <pre className="p-3 rounded-xl bg-zinc-950 border border-zinc-800 font-mono text-purple-300 overflow-x-auto">
                {JSON.stringify(jwtData.payload, null, 2)}
              </pre>
            </div>
          </div>

          {/* Dates & Signature */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-zinc-950/60 p-3 rounded-2xl border border-zinc-800">
            {jwtData.expiresAtFormatted && (
              <div>
                <span className="text-zinc-400 font-semibold">{lang === 'es' ? 'Fecha de Expiración (exp):' : 'Expires At (exp):'}</span>{' '}
                <span className="font-mono text-zinc-200">{jwtData.expiresAtFormatted}</span>
              </div>
            )}
            {jwtData.issuedAtFormatted && (
              <div>
                <span className="text-zinc-400 font-semibold">{lang === 'es' ? 'Emitido en (iat):' : 'Issued At (iat):'}</span>{' '}
                <span className="font-mono text-zinc-200">{jwtData.issuedAtFormatted}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
