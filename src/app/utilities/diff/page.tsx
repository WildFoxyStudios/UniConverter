'use client';

import React, { useState } from 'react';
import { diffLines, diffWords, Change } from 'diff';
import {
  GitCompare,
  Copy,
  Check,
  Download,
  Upload,
  RefreshCw,
  Columns,
  List,
} from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { useI18n } from '@/lib/i18n/context';

export default function DiffCheckerPage() {
  const { lang } = useI18n();
  const [originalText, setOriginalText] = useState<string>(
    `function calculateTax(amount) {\n  return amount * 0.15;\n}`
  );
  const [modifiedText, setModifiedText] = useState<string>(
    `function calculateTax(amount, rate = 0.18) {\n  // Updated tax bracket\n  return amount * rate;\n}`
  );

  const [diffMode, setDiffMode] = useState<'lines' | 'words'>('lines');
  const [viewMode, setViewMode] = useState<'split' | 'unified'>('split');
  const [ignoreWhitespace, setIgnoreWhitespace] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  // Compute diff
  const computeDiff = (): Change[] => {
    const orig = ignoreWhitespace ? originalText.replace(/[ \t]+/g, ' ') : originalText;
    const mod = ignoreWhitespace ? modifiedText.replace(/[ \t]+/g, ' ') : modifiedText;

    if (diffMode === 'lines') {
      return diffLines(orig, mod);
    }
    return diffWords(orig, mod);
  };

  const changes = computeDiff();

  const stats = changes.reduce(
    (acc, part) => {
      const count = part.value.split('\n').filter((l) => l.length > 0).length || 1;
      if (part.added) acc.added += count;
      else if (part.removed) acc.removed += count;
      else acc.unchanged += count;
      return acc;
    },
    { added: 0, removed: 0, unchanged: 0 }
  );

  const handleCopyUnified = () => {
    const raw = changes
      .map((p) => {
        const prefix = p.added ? '+ ' : p.removed ? '- ' : '  ';
        return p.value
          .split('\n')
          .filter((l) => l.length > 0)
          .map((l) => prefix + l)
          .join('\n');
      })
      .join('\n');

    navigator.clipboard.writeText(raw);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadPatch = () => {
    const raw = changes
      .map((p) => {
        const prefix = p.added ? '+ ' : p.removed ? '- ' : '  ';
        return p.value
          .split('\n')
          .filter((l) => l.length > 0)
          .map((l) => prefix + l)
          .join('\n');
      })
      .join('\n');

    const blob = new Blob([raw], { type: 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'changes.diff';
    a.click();
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title={lang === 'es' ? 'Comparador de Texto y Código (Diff)' : 'Text & Code Diff Checker'}
        description={
          lang === 'es'
            ? 'Compara dos textos, archivos o fragmentos de código línea por línea o palabra por palabra con vista lado a lado o unificada.'
            : 'Compare two texts, files, or code snippets side-by-side or unified with syntax change highlighting.'
        }
        category="utilities"
        categoryName={lang === 'es' ? 'Utilidades' : 'Utilities'}
        currentToolId="diff"
      />

      {/* Top Options Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 mb-6 bg-zinc-900/60 border border-zinc-800 rounded-2xl backdrop-blur-xl">
        <div className="flex flex-wrap items-center gap-3">
          {/* Diff Mode (lines / words) */}
          <div className="flex p-0.5 bg-zinc-950 border border-zinc-800 rounded-xl text-xs font-semibold">
            <button
              onClick={() => setDiffMode('lines')}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                diffMode === 'lines' ? 'bg-indigo-600 text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              {lang === 'es' ? 'Líneas' : 'Lines'}
            </button>
            <button
              onClick={() => setDiffMode('words')}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                diffMode === 'words' ? 'bg-indigo-600 text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              {lang === 'es' ? 'Palabras' : 'Words'}
            </button>
          </div>

          {/* View Mode (split / unified) */}
          <div className="flex p-0.5 bg-zinc-950 border border-zinc-800 rounded-xl text-xs font-semibold">
            <button
              onClick={() => setViewMode('split')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition cursor-pointer ${
                viewMode === 'split' ? 'bg-indigo-600 text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Columns className="w-3.5 h-3.5" />
              <span>{lang === 'es' ? 'Lado a Lado' : 'Side-by-Side'}</span>
            </button>
            <button
              onClick={() => setViewMode('unified')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition cursor-pointer ${
                viewMode === 'unified' ? 'bg-indigo-600 text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>{lang === 'es' ? 'Unificado' : 'Unified'}</span>
            </button>
          </div>

          {/* Ignore whitespace toggle */}
          <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={ignoreWhitespace}
              onChange={(e) => setIgnoreWhitespace(e.target.checked)}
              className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
            />
            <span>{lang === 'es' ? 'Ignorar espacios' : 'Ignore Whitespace'}</span>
          </label>
        </div>

        {/* Stats Pill & Actions */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-mono">
            <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 font-bold">
              +{stats.added}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-rose-500/20 text-rose-300 font-bold">
              -{stats.removed}
            </span>
          </div>

          <button
            onClick={handleCopyUnified}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-750 text-white text-xs font-semibold transition cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? (lang === 'es' ? '¡Copiado!' : 'Copied') : (lang === 'es' ? 'Copiar diff' : 'Copy diff')}</span>
          </button>

          <button
            onClick={handleDownloadPatch}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-750 text-white text-xs font-semibold transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-indigo-400" />
            <span>.patch</span>
          </button>
        </div>
      </div>

      {/* Input Editors (Original vs Modified) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div>
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
            <span>{lang === 'es' ? 'Texto Original' : 'Original Text'}</span>
            <button
              onClick={() => setOriginalText('')}
              className="text-[11px] text-zinc-500 hover:text-zinc-300"
            >
              {lang === 'es' ? 'Limpiar' : 'Clear'}
            </button>
          </div>
          <textarea
            rows={8}
            value={originalText}
            onChange={(e) => setOriginalText(e.target.value)}
            className="w-full px-4 py-3 bg-zinc-950 border border-zinc-800 rounded-2xl text-zinc-200 font-mono text-xs focus:border-indigo-500 focus:outline-none resize-y"
          />
        </div>

        <div>
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
            <span>{lang === 'es' ? 'Texto Modificado' : 'Modified Text'}</span>
            <button
              onClick={() => setModifiedText('')}
              className="text-[11px] text-zinc-500 hover:text-zinc-300"
            >
              {lang === 'es' ? 'Limpiar' : 'Clear'}
            </button>
          </div>
          <textarea
            rows={8}
            value={modifiedText}
            onChange={(e) => setModifiedText(e.target.value)}
            className="w-full px-4 py-3 bg-zinc-950 border border-zinc-800 rounded-2xl text-zinc-200 font-mono text-xs focus:border-indigo-500 focus:outline-none resize-y"
          />
        </div>
      </div>

      {/* Visual Diff View */}
      <div className="border border-zinc-800 rounded-3xl overflow-hidden bg-zinc-950 shadow-2xl">
        <div className="p-3 bg-zinc-900 border-b border-zinc-800 text-xs font-bold text-zinc-400 uppercase tracking-wider">
          {lang === 'es' ? 'Resultado de la Comparación' : 'Diff Output'}
        </div>

        <div className="p-4 font-mono text-xs overflow-x-auto whitespace-pre leading-relaxed select-text">
          {changes.map((part, index) => {
            const bgClass = part.added
              ? 'bg-emerald-950/40 text-emerald-300 border-l-2 border-emerald-500'
              : part.removed
              ? 'bg-rose-950/40 text-rose-300 line-through border-l-2 border-rose-500'
              : 'text-zinc-300';

            return (
              <span key={index} className={`inline-block w-full px-2 py-0.5 rounded-sm ${bgClass}`}>
                {part.added ? '+ ' : part.removed ? '- ' : '  '}
                {part.value}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
