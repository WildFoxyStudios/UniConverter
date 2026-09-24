'use client';

import React from 'react';
import Link from 'next/link';
import { Music, ArrowRight, Scissors, Layers, Sliders, Volume2, Gauge, Activity, RotateCcw, Mic, Repeat, Sparkles, FileAudio, MicOff, Radio, AudioLines, AudioWaveform } from 'lucide-react';
import { getToolsByCategory, CATEGORIES } from '@/lib/tools-registry';
import { useI18n } from '@/lib/i18n/context';

export default function AudioHubPage() {
  const { lang, t } = useI18n();
  const tools = getToolsByCategory('audio');
  const cat = CATEGORIES.find((c) => c.id === 'audio');

  const getIcon = (id: string) => {
    switch (id) {
      case 'audio-cutter': return <Scissors className="w-6 h-6 text-amber-400" />;
      case 'audio-joiner': return <Layers className="w-6 h-6 text-amber-400" />;
      case 'audio-equalizer': return <Sliders className="w-6 h-6 text-amber-400" />;
      case 'audio-volume': return <Volume2 className="w-6 h-6 text-amber-400" />;
      case 'audio-speed': return <Gauge className="w-6 h-6 text-amber-400" />;
      case 'audio-pitch': return <Activity className="w-6 h-6 text-amber-400" />;
      case 'audio-reverse': return <RotateCcw className="w-6 h-6 text-amber-400" />;
      case 'audio-voice-recorder': return <Mic className="w-6 h-6 text-amber-400" />;
      case 'audio-converter': return <FileAudio className="w-6 h-6 text-amber-400" />;
      case 'audio-vocal-remover': return <MicOff className="w-6 h-6 text-amber-400" />;
      case 'audio-tone-generator': return <Radio className="w-6 h-6 text-amber-400" />;
      case 'audio-tuner': return <AudioLines className="w-6 h-6 text-amber-400" />;
      case 'audio-visualizer': return <AudioWaveform className="w-6 h-6 text-amber-400" />;
      case 'audio-bpm-finder': return <Activity className="w-6 h-6 text-amber-400" />;
      default: return <Music className="w-6 h-6 text-amber-400" />;
    }
  };

  const title = lang === 'es' ? cat?.titleEs : cat?.title;
  const description = lang === 'es' ? cat?.descriptionEs : cat?.description;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-12">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-xs font-semibold text-amber-400 mb-4">
          <Music className="w-3.5 h-3.5" />
          <span>{lang === 'es' ? 'Suite de Audio Profesional' : 'Professional Audio Suite'}</span>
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
              className="group glass-panel rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-zinc-800 hover:border-amber-500/40 hover:bg-zinc-900/80 transition-all flex flex-col justify-between touch-manipulation min-h-[220px]"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center group-hover:scale-105 transition-transform">
                    {getIcon(tool.id)}
                  </div>
                  {tool.badge && (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                      {tool.badge}
                    </span>
                  )}
                </div>

                <h2 className="text-base sm:text-lg font-bold text-white mb-2 group-hover:text-amber-300 transition-colors">
                  {toolName}
                </h2>
                <p className="text-xs text-zinc-400 leading-relaxed mb-6 line-clamp-3">
                  {toolDesc}
                </p>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-zinc-800/80 text-xs text-amber-400 font-semibold group-hover:translate-x-0.5 transition-transform">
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
