'use client';

import React from 'react';
import Link from 'next/link';
import { Sparkles, Shield, Cpu, Zap, Heart } from 'lucide-react';
import { CATEGORIES, getToolsByCategory } from '@/lib/tools-registry';
import { useI18n } from '@/lib/i18n/context';
import { AppIcon } from '@/components/shared/AppIcon';

export function Footer() {
  const { lang } = useI18n();

  return (
    <footer className="border-t border-zinc-850 bg-zinc-950/90 text-zinc-400 text-xs mt-24">
      {/* Privacy guarantee banner */}
      <div className="border-b border-zinc-850/80 bg-zinc-900/30 py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white">
                {lang === 'es' ? 'Privacidad Absoluta Garantizada' : 'Absolute Privacy Guaranteed'}
              </h4>
              <p className="text-zinc-400">
                {lang === 'es'
                  ? 'Todo el procesamiento se ejecuta de forma local en tu navegador. Tus archivos nunca salen de tu dispositivo.'
                  : 'All processing runs locally in your browser. Your files never leave your device.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs font-mono text-zinc-400">
            <span className="flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              <span>{lang === 'es' ? 'Cero Subida a Servidores' : 'Zero Server Uploads'}</span>
            </span>
            <span className="flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-indigo-400" />
              <span>{lang === 'es' ? 'Aceleración por Hardware' : 'Hardware Acceleration'}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Main footer navigation */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8 mb-12">
          {CATEGORIES.map((cat) => (
            <div key={cat.id}>
              <h5 className="font-bold text-white mb-3 text-xs uppercase tracking-wider">
                <Link href={`/${cat.id}`} className="hover:text-indigo-400 transition-colors">
                  {cat.title}
                </Link>
              </h5>
              <ul className="space-y-2">
                {getToolsByCategory(cat.id).slice(0, 6).map((tool) => (
                  <li key={tool.id}>
                    <Link
                      href={tool.path}
                      className="text-zinc-400 hover:text-zinc-200 transition-colors line-clamp-1"
                    >
                      {tool.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom copyright and credits */}
        <div className="pt-8 border-t border-zinc-850 flex flex-col md:flex-row items-center justify-between gap-4 text-zinc-500 text-center md:text-left">
          <div className="flex items-center gap-2.5">
            <AppIcon className="w-6 h-6" withShadow={false} />
            <span>
              <strong className="text-zinc-300 font-semibold">UniConverter</strong> • An application by <strong className="text-zinc-300 font-semibold">Wildfoxy Studios</strong>
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-1 text-xs text-zinc-400">
            <span>Created with</span>
            <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500 mx-0.5" />
            <span>by <strong className="text-zinc-200">Sandy Javier Echevarria Montenegro</strong></span>
          </div>
        </div>
      </div>
    </footer>
  );
}
