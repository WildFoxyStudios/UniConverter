'use client';

import React from 'react';
import Link from 'next/link';
import { Sparkles, ArrowRight, Archive, ShieldCheck, QrCode, Palette, GitCompare, FileJson, Binary, KeyRound, Barcode } from 'lucide-react';
import { getToolsByCategory, CATEGORIES } from '@/lib/tools-registry';
import { useI18n } from '@/lib/i18n/context';

export default function UtilitiesHubPage() {
  const { lang, t } = useI18n();
  const tools = getToolsByCategory('utilities');
  const cat = CATEGORIES.find((c) => c.id === 'utilities');

  const getIcon = (id: string) => {
    switch (id) {
      case 'archive-extractor': return <Archive className="w-6 h-6 text-blue-400" />;
      case 'hash-checksum': return <ShieldCheck className="w-6 h-6 text-blue-400" />;
      case 'qr-code': return <QrCode className="w-6 h-6 text-blue-400" />;
      case 'color-palette': return <Palette className="w-6 h-6 text-blue-400" />;
      case 'diff': return <GitCompare className="w-6 h-6 text-blue-400" />;
      case 'data-converter': return <FileJson className="w-6 h-6 text-blue-400" />;
      case 'encoder-decoder': return <Binary className="w-6 h-6 text-blue-400" />;
      case 'password-generator': return <KeyRound className="w-6 h-6 text-blue-400" />;
      case 'barcode-generator': return <Barcode className="w-6 h-6 text-blue-400" />;
      default: return <Sparkles className="w-6 h-6 text-blue-400" />;
    }
  };

  const title = lang === 'es' ? cat?.titleEs : cat?.title;
  const description = lang === 'es' ? cat?.descriptionEs : cat?.description;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-12">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-xs font-semibold text-blue-400 mb-4">
          <Sparkles className="w-3.5 h-3.5" />
          <span>{lang === 'es' ? 'Utilidades y Herramientas del Sistema' : 'System Utilities & Tools'}</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight mb-4">
          {title}
        </h1>
        <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
          {description}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 max-w-4xl mx-auto">
        {tools.map((tool) => {
          const toolName = lang === 'es' ? tool.nameEs : tool.name;
          const toolDesc = lang === 'es' ? tool.descriptionEs : tool.description;

          return (
            <Link
              key={tool.id}
              href={tool.path}
              className="group glass-panel rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-zinc-800 hover:border-blue-500/40 hover:bg-zinc-900/80 transition-all flex flex-col justify-between touch-manipulation min-h-[220px]"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 rounded-2xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center group-hover:scale-105 transition-transform">
                    {getIcon(tool.id)}
                  </div>
                  {tool.badge && (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                      {tool.badge}
                    </span>
                  )}
                </div>

                <h2 className="text-base sm:text-lg font-bold text-white mb-2 group-hover:text-blue-300 transition-colors">
                  {toolName}
                </h2>
                <p className="text-xs text-zinc-400 leading-relaxed mb-6 line-clamp-3">
                  {toolDesc}
                </p>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-zinc-800/80 text-xs text-blue-400 font-semibold group-hover:translate-x-0.5 transition-transform">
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
