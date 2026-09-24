'use client';

import React from 'react';
import Link from 'next/link';
import { Film, ArrowRight, Scissors, Crop, RotateCw, Gauge, Volume2, MonitorPlay, Camera, Type, Sparkles, Layers, Sliders, Subtitles, Speech, FileVideo, EyeOff, FlipHorizontal, Maximize, Repeat, Activity, Image, Music } from 'lucide-react';
import { getToolsByCategory, CATEGORIES } from '@/lib/tools-registry';
import { useI18n } from '@/lib/i18n/context';

export default function VideoHubPage() {
  const { lang, t } = useI18n();
  const tools = getToolsByCategory('video');
  const cat = CATEGORIES.find((c) => c.id === 'video');

  const getIcon = (id: string) => {
    switch (id) {
      case 'video-trim': return <Scissors className="w-6 h-6 text-purple-400" />;
      case 'video-crop': return <Crop className="w-6 h-6 text-purple-400" />;
      case 'video-rotate': return <RotateCw className="w-6 h-6 text-purple-400" />;
      case 'video-flip': return <FlipHorizontal className="w-6 h-6 text-purple-400" />;
      case 'video-resize': return <Maximize className="w-6 h-6 text-purple-400" />;
      case 'video-loop': return <Repeat className="w-6 h-6 text-purple-400" />;
      case 'video-speed': return <Gauge className="w-6 h-6 text-purple-400" />;
      case 'video-volume': return <Volume2 className="w-6 h-6 text-purple-400" />;
      case 'video-add-audio': return <Music className="w-6 h-6 text-purple-400" />;
      case 'video-add-text': return <Type className="w-6 h-6 text-purple-400" />;
      case 'video-screen-recorder': return <MonitorPlay className="w-6 h-6 text-purple-400" />;
      case 'video-webcam-recorder': return <Camera className="w-6 h-6 text-purple-400" />;
      case 'video-merge': return <Layers className="w-6 h-6 text-purple-400" />;
      case 'video-add-image': return <Image className="w-6 h-6 text-purple-400" />;
      case 'video-remove-logo': return <EyeOff className="w-6 h-6 text-purple-400" />;
      case 'video-text-to-speech': return <Speech className="w-6 h-6 text-purple-400" />;
      case 'video-stabilize': return <Activity className="w-6 h-6 text-purple-400" />;
      case 'video-converter': return <FileVideo className="w-6 h-6 text-purple-400" />;
      case 'video-to-gif': return <Sparkles className="w-6 h-6 text-purple-400" />;
      case 'video-frame-grabber': return <Camera className="w-6 h-6 text-purple-400" />;
      case 'video-subtitles': return <Subtitles className="w-6 h-6 text-purple-400" />;
      case 'video-editor': return <Sliders className="w-6 h-6 text-purple-400" />;
      case 'video-chroma-key': return <Layers className="w-6 h-6 text-purple-400" />;
      default: return <Film className="w-6 h-6 text-purple-400" />;
    }
  };

  const title = lang === 'es' ? cat?.titleEs : cat?.title;
  const description = lang === 'es' ? cat?.descriptionEs : cat?.description;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-12">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-500/10 border border-purple-500/20 text-xs font-semibold text-purple-400 mb-4">
          <Film className="w-3.5 h-3.5" />
          <span>{lang === 'es' ? 'Suite de Video Profesional' : 'Professional Video Suite'}</span>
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
              className="group glass-panel rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-zinc-800 hover:border-purple-500/40 hover:bg-zinc-900/80 transition-all flex flex-col justify-between touch-manipulation min-h-[220px]"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 rounded-2xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center group-hover:scale-105 transition-transform">
                    {getIcon(tool.id)}
                  </div>
                  {tool.badge && (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                      {tool.badge}
                    </span>
                  )}
                </div>

                <h2 className="text-base sm:text-lg font-bold text-white mb-2 group-hover:text-purple-300 transition-colors">
                  {toolName}
                </h2>
                <p className="text-xs text-zinc-400 leading-relaxed mb-6 line-clamp-3">
                  {toolDesc}
                </p>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-zinc-800/80 text-xs text-purple-400 font-semibold group-hover:translate-x-0.5 transition-transform">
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
