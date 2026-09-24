'use client';

import React from 'react';
import Link from 'next/link';
import { FileText, ArrowRight, FilePlus, Split, RotateCw, Image as ImageIcon, Stamp, Hash, Lock, LayoutGrid, Minimize2, Unlock, FileSpreadsheet, Table, PenTool, EyeOff, FileCode, FileUp } from 'lucide-react';
import { getToolsByCategory, CATEGORIES } from '@/lib/tools-registry';
import { useI18n } from '@/lib/i18n/context';

export default function PdfHubPage() {
  const { lang, t } = useI18n();
  const tools = getToolsByCategory('pdf');
  const cat = CATEGORIES.find((c) => c.id === 'pdf');

  const getIcon = (id: string) => {
    switch (id) {
      case 'pdf-merge': return <FilePlus className="w-6 h-6 text-rose-400" />;
      case 'pdf-split': return <Split className="w-6 h-6 text-rose-400" />;
      case 'pdf-compress': return <Minimize2 className="w-6 h-6 text-rose-400" />;
      case 'pdf-unlock': return <Unlock className="w-6 h-6 text-rose-400" />;
      case 'pdf-protect': return <Lock className="w-6 h-6 text-rose-400" />;
      case 'pdf-rotate': return <RotateCw className="w-6 h-6 text-rose-400" />;
      case 'pdf-img-to-pdf':
      case 'pdf-pdf-to-img': return <ImageIcon className="w-6 h-6 text-rose-400" />;
      case 'pdf-pdf-to-text': return <FileCode className="w-6 h-6 text-rose-400" />;
      case 'pdf-watermark': return <Stamp className="w-6 h-6 text-rose-400" />;
      case 'pdf-page-numbers': return <Hash className="w-6 h-6 text-rose-400" />;
      case 'pdf-organize': return <LayoutGrid className="w-6 h-6 text-rose-400" />;
      case 'pdf-pdf-to-word': return <FileText className="w-6 h-6 text-rose-400" />;
      case 'pdf-word-to-pdf': return <FileUp className="w-6 h-6 text-rose-400" />;
      case 'pdf-pdf-to-excel': return <FileSpreadsheet className="w-6 h-6 text-rose-400" />;
      case 'pdf-excel-to-pdf': return <Table className="w-6 h-6 text-rose-400" />;
      case 'pdf-sign': return <PenTool className="w-6 h-6 text-rose-400" />;
      case 'pdf-redact': return <EyeOff className="w-6 h-6 text-rose-400" />;
      case 'pdf-metadata': return <FileText className="w-6 h-6 text-rose-400" />;
      default: return <FileText className="w-6 h-6 text-rose-400" />;
    }
  };

  const title = lang === 'es' ? cat?.titleEs : cat?.title;
  const description = lang === 'es' ? cat?.descriptionEs : cat?.description;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-12">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-rose-500/10 border border-rose-500/20 text-xs font-semibold text-rose-400 mb-4">
          <FileText className="w-3.5 h-3.5" />
          <span>{lang === 'es' ? 'Suite de Documentos PDF' : 'Professional PDF Suite'}</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight mb-4">
          {title}
        </h1>
        <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
          {description}
        </p>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        {tools.map((tool) => {
          const toolName = lang === 'es' ? tool.nameEs : tool.name;
          const toolDesc = lang === 'es' ? tool.descriptionEs : tool.description;

          return (
            <Link
              key={tool.id}
              href={tool.path}
              className="group glass-panel rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-zinc-800 hover:border-rose-500/40 hover:bg-zinc-900/80 transition-all flex flex-col justify-between touch-manipulation min-h-[220px]"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center group-hover:scale-105 transition-transform">
                    {getIcon(tool.id)}
                  </div>
                  {tool.badge && (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                      {tool.badge}
                    </span>
                  )}
                </div>

                <h2 className="text-base sm:text-lg font-bold text-white mb-2 group-hover:text-rose-300 transition-colors">
                  {toolName}
                </h2>
                <p className="text-xs text-zinc-400 leading-relaxed mb-6 line-clamp-3">
                  {toolDesc}
                </p>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-zinc-800/80 text-xs text-rose-400 font-semibold group-hover:translate-x-0.5 transition-transform">
                <span>{t('common.open')}</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
