'use client';

import React, { useState, useEffect } from 'react';
import { Repeat, Copy, Check, Download, ArrowRight, FileCode, AlertCircle, Sparkles } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { convertData, DataFormat } from '@/lib/utilities/data-conversion-engine';
import { useI18n } from '@/lib/i18n/context';

const SAMPLE_JSON = `[
  {
    "id": 1,
    "name": "UniConverter Studio",
    "creator": "Sandy Javier Echevarria Montenegro",
    "studio": "Wildfoxy Studios",
    "active": true
  },
  {
    "id": 2,
    "name": "Audio Pitch Shifter",
    "category": "Audio",
    "clientSide": true
  }
]`;

export default function DataConverterPage() {
  const { lang } = useI18n();
  const [fromFormat, setFromFormat] = useState<DataFormat>('json');
  const [toFormat, setToFormat] = useState<DataFormat>('csv');
  const [inputData, setInputData] = useState<string>(SAMPLE_JSON);
  const [outputData, setOutputData] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);

  // Re-run conversion
  const handleConvert = () => {
    if (!inputData.trim()) {
      setOutputData('');
      setError(null);
      return;
    }

    try {
      const result = convertData(inputData, fromFormat, toFormat);
      setOutputData(result);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  useEffect(() => {
    handleConvert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inputData, fromFormat, toFormat]);

  const handleSwap = () => {
    const tempFormat = fromFormat;
    setFromFormat(toFormat);
    setToFormat(tempFormat);
    if (outputData && !error) {
      setInputData(outputData);
    }
  };

  const handleCopy = () => {
    if (!outputData) return;
    navigator.clipboard.writeText(outputData);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    if (!outputData) return;
    const mime =
      toFormat === 'json'
        ? 'application/json'
        : toFormat === 'csv'
        ? 'text/csv'
        : 'text/yaml';
    const blob = new Blob([outputData], { type: mime });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `data_${Date.now()}.${toFormat}`;
    a.click();
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title={lang === 'es' ? 'Conversor de Datos (JSON, CSV, YAML)' : 'Universal Data Converter (JSON, CSV, YAML)'}
        description={
          lang === 'es'
            ? 'Convierte estructuras de datos bidireccionalmente entre JSON, tablas CSV y documentos YAML en tiempo real con validación sintáctica.'
            : 'Convert structured data seamlessly between JSON, CSV spreadsheets, and YAML files in real time.'
        }
        category="utilities"
        categoryName={lang === 'es' ? 'Utilidades' : 'Utilities'}
        currentToolId="data-converter"
      />

      {/* Format Selector Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 mb-6 bg-zinc-900/60 border border-zinc-800 rounded-3xl backdrop-blur-xl">
        <div className="flex items-center gap-2">
          <span className="text-xs text-zinc-400 font-semibold">{lang === 'es' ? 'De:' : 'From:'}</span>
          <div className="flex p-0.5 bg-zinc-950 border border-zinc-800 rounded-xl text-xs font-bold">
            {(['json', 'csv', 'yaml'] as const).map((fmt) => (
              <button
                key={fmt}
                onClick={() => setFromFormat(fmt)}
                className={`px-3 py-1.5 rounded-lg uppercase transition cursor-pointer ${
                  fromFormat === fmt ? 'bg-indigo-600 text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {fmt}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={handleSwap}
          className="p-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-750 text-zinc-300 hover:text-white transition cursor-pointer border border-zinc-700"
          title={lang === 'es' ? 'Intercambiar formatos' : 'Swap formats'}
        >
          <Repeat className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2">
          <span className="text-xs text-zinc-400 font-semibold">{lang === 'es' ? 'A:' : 'To:'}</span>
          <div className="flex p-0.5 bg-zinc-950 border border-zinc-800 rounded-xl text-xs font-bold">
            {(['json', 'csv', 'yaml'] as const).map((fmt) => (
              <button
                key={fmt}
                onClick={() => setToFormat(fmt)}
                className={`px-3 py-1.5 rounded-lg uppercase transition cursor-pointer ${
                  toFormat === fmt ? 'bg-emerald-600 text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {fmt}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleCopy}
            disabled={!outputData || !!error}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-750 disabled:opacity-40 text-white text-xs font-semibold border border-zinc-700 transition cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? '¡Copiado!' : (lang === 'es' ? 'Copiar' : 'Copy')}</span>
          </button>

          <button
            onClick={handleDownload}
            disabled={!outputData || !!error}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-xs font-semibold shadow-md transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>.{toFormat}</span>
          </button>
        </div>
      </div>

      {/* Error alert if syntax invalid */}
      {error && (
        <div className="mb-4 p-3 bg-rose-500/10 border border-rose-500/30 rounded-2xl flex items-center gap-2 text-rose-300 text-xs font-mono">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Dual Textareas */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2 block">
            {fromFormat.toUpperCase()} ({lang === 'es' ? 'Entrada' : 'Input'})
          </label>
          <textarea
            rows={18}
            value={inputData}
            onChange={(e) => setInputData(e.target.value)}
            placeholder={`Enter ${fromFormat.toUpperCase()} here...`}
            className="w-full px-4 py-3 bg-zinc-950 border border-zinc-800 rounded-3xl text-zinc-200 font-mono text-xs focus:border-indigo-500 focus:outline-none resize-none leading-relaxed shadow-xl"
          />
        </div>

        <div>
          <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2 block">
            {toFormat.toUpperCase()} ({lang === 'es' ? 'Resultado' : 'Output'})
          </label>
          <textarea
            rows={18}
            readOnly
            value={outputData}
            placeholder={`Converted ${toFormat.toUpperCase()} will appear here...`}
            className="w-full px-4 py-3 bg-zinc-950 border border-zinc-800 rounded-3xl text-zinc-200 font-mono text-xs focus:border-emerald-500 focus:outline-none resize-none leading-relaxed shadow-xl select-all"
          />
        </div>
      </div>
    </div>
  );
}
