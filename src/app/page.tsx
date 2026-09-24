'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  Search,
  Lock,
  Zap,
  ArrowRight,
  Film,
  Music,
  FileText,
  Repeat,
  Sliders,
  Scissors,
  Split,
  MonitorPlay,
  RotateCw,
  Crop,
  Layers,
  Archive,
  Volume2,
  Mic,
  Maximize,
  FlipHorizontal,
  Activity,
  Minimize2,
  Unlock,
  Image,
  FileCode,
  ShieldCheck,
  ShieldAlert,
  Globe,
  Code2,
  Subtitles,
  Speech,
  FileVideo,
  FileAudio,
  Radio,
  AudioLines,
  AudioWaveform,
  EyeOff,
  Wand2,
  FileJson,
  Binary,
  Camera,
  Type,
  Gauge,
  RotateCcw,
  MicOff,
  FilePlus,
  ImagePlus,
  Stamp,
  Hash,
  LayoutGrid,
  FileUp,
  FileSpreadsheet,
  Table,
  PenTool,
  QrCode,
  Palette,
  GitCompare,
  KeyRound,
  Barcode,
  Eraser,
} from 'lucide-react';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { CATEGORIES, TOOLS, ToolCategory } from '@/lib/tools-registry';
import { useI18n } from '@/lib/i18n/context';
import { AppIcon } from '@/components/shared/AppIcon';

export default function HomePage() {
  const [selectedCategory, setSelectedCategory] = useState<ToolCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const { lang, t } = useI18n();

  const filteredTools = TOOLS.filter((t) => {
    const matchesCat = selectedCategory === 'all' || t.category === selectedCategory;
    const query = searchQuery.toLowerCase().trim();
    if (!query) return matchesCat;

    const matchesQuery =
      t.name.toLowerCase().includes(query) ||
      t.nameEs.toLowerCase().includes(query) ||
      t.description.toLowerCase().includes(query) ||
      t.descriptionEs.toLowerCase().includes(query) ||
      t.keywords.some((k) => k.toLowerCase().includes(query));

    return matchesCat && matchesQuery;
  });

  const getToolIcon = (iconName: string) => {
    switch (iconName) {
      case 'Film': return <Film className="w-5 h-5" />;
      case 'Scissors': return <Scissors className="w-5 h-5" />;
      case 'Crop': return <Crop className="w-5 h-5" />;
      case 'RotateCw': return <RotateCw className="w-5 h-5" />;
      case 'FlipHorizontal': return <FlipHorizontal className="w-5 h-5" />;
      case 'Maximize': return <Maximize className="w-5 h-5" />;
      case 'Volume2': return <Volume2 className="w-5 h-5" />;
      case 'MonitorPlay': return <MonitorPlay className="w-5 h-5" />;
      case 'Camera': return <Camera className="w-5 h-5" />;
      case 'Layers': return <Layers className="w-5 h-5" />;
      case 'Sliders': return <Sliders className="w-5 h-5" />;
      case 'Activity': return <Activity className="w-5 h-5" />;
      case 'Mic': return <Mic className="w-5 h-5" />;
      case 'Split': return <Split className="w-5 h-5" />;
      case 'Minimize2': return <Minimize2 className="w-5 h-5" />;
      case 'Unlock': return <Unlock className="w-5 h-5" />;
      case 'Lock': return <Lock className="w-5 h-5" />;
      case 'Image': return <Image className="w-5 h-5" />;
      case 'ImagePlus': return <ImagePlus className="w-5 h-5" />;
      case 'FileCode': return <FileCode className="w-5 h-5" />;
      case 'Archive': return <Archive className="w-5 h-5" />;
      case 'Repeat': return <Repeat className="w-5 h-5" />;
      case 'ShieldCheck': return <ShieldCheck className="w-5 h-5" />;
      case 'ShieldAlert': return <ShieldAlert className="w-5 h-5" />;
      case 'Globe': return <Globe className="w-5 h-5" />;
      case 'Code2': return <Code2 className="w-5 h-5" />;
      case 'FileText': return <FileText className="w-5 h-5" />;
      case 'Subtitles': return <Subtitles className="w-5 h-5" />;
      case 'Speech': return <Speech className="w-5 h-5" />;
      case 'FileVideo': return <FileVideo className="w-5 h-5" />;
      case 'FileAudio': return <FileAudio className="w-5 h-5" />;
      case 'Radio': return <Radio className="w-5 h-5" />;
      case 'AudioLines': return <AudioLines className="w-5 h-5" />;
      case 'AudioWaveform': return <AudioWaveform className="w-5 h-5" />;
      case 'EyeOff': return <EyeOff className="w-5 h-5" />;
      case 'Wand2': return <Wand2 className="w-5 h-5" />;
      case 'FileJson': return <FileJson className="w-5 h-5" />;
      case 'Binary': return <Binary className="w-5 h-5" />;
      case 'Type': return <Type className="w-5 h-5" />;
      case 'Gauge': return <Gauge className="w-5 h-5" />;
      case 'RotateCcw': return <RotateCcw className="w-5 h-5" />;
      case 'MicOff': return <MicOff className="w-5 h-5" />;
      case 'FilePlus': return <FilePlus className="w-5 h-5" />;
      case 'Stamp': return <Stamp className="w-5 h-5" />;
      case 'Hash': return <Hash className="w-5 h-5" />;
      case 'LayoutGrid': return <LayoutGrid className="w-5 h-5" />;
      case 'FileUp': return <FileUp className="w-5 h-5" />;
      case 'FileSpreadsheet': return <FileSpreadsheet className="w-5 h-5" />;
      case 'Table': return <Table className="w-5 h-5" />;
      case 'PenTool': return <PenTool className="w-5 h-5" />;
      case 'QrCode': return <QrCode className="w-5 h-5" />;
      case 'Palette': return <Palette className="w-5 h-5" />;
      case 'GitCompare': return <GitCompare className="w-5 h-5" />;
      case 'KeyRound': return <KeyRound className="w-5 h-5" />;
      case 'Barcode': return <Barcode className="w-5 h-5" />;
      case 'Eraser': return <Eraser className="w-5 h-5" />;
      default: return <Sparkles className="w-5 h-5" />;
    }
  };

  return (
    <div className="flex flex-col items-center">
      {/* Hero Section */}
      <section className="relative w-full overflow-hidden pt-12 pb-16 md:pt-20 md:pb-24 px-4 sm:px-6 lg:px-8 border-b border-zinc-800/60">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[350px] bg-gradient-to-tr from-indigo-600/15 via-purple-600/15 to-pink-500/10 blur-[130px] rounded-full pointer-events-none" />

        <div className="max-w-4xl mx-auto text-center relative z-10">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-zinc-900 border border-zinc-700/80 text-xs text-zinc-300 mb-6 shadow-sm">
            <AppIcon className="w-4 h-4" withShadow={false} />
            <span className="font-semibold text-white">UniConverter</span>
            <span className="text-zinc-500">•</span>
            <span>{t('hero.badge')}</span>
          </div>

          {/* Headline */}
          <h1 className="text-3xl sm:text-5xl md:text-6xl font-black text-white tracking-tight leading-[1.1] mb-6">
            {t('hero.title1')}{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-pink-400 to-indigo-400">
              {t('hero.title2')}
            </span>{' '}
            {t('hero.title3')}
          </h1>

          <p className="text-base sm:text-xl text-zinc-400 max-w-2xl mx-auto mb-10 leading-relaxed">
            {t('hero.subtitle')}
          </p>

          {/* Smart Universal Dropzone */}
          <div className="max-w-2xl mx-auto mb-8">
            <SmartDropzone
              title={t('hero.dropzoneTitle')}
              subtitle={t('hero.dropzoneSubtitle')}
              icon="universal"
            />
          </div>

          {/* Quick shortcuts pills */}
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-zinc-400">
            <span className="font-medium text-zinc-500">{t('hero.shortcuts')}</span>
            <Link
              href="/video/trim"
              className="px-3 py-1.5 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-800 transition-colors flex items-center gap-1.5"
            >
              <Film className="w-3.5 h-3.5 text-purple-400" /> {t('hero.trimVideo')}
            </Link>
            <Link
              href="/audio/cutter"
              className="px-3 py-1.5 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-800 transition-colors flex items-center gap-1.5"
            >
              <Music className="w-3.5 h-3.5 text-amber-400" /> {t('hero.audioCutter')}
            </Link>
            <Link
              href="/pdf/merge"
              className="px-3 py-1.5 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-800 transition-colors flex items-center gap-1.5"
            >
              <FileText className="w-3.5 h-3.5 text-rose-400" /> {t('hero.mergePdf')}
            </Link>
            <Link
              href="/video/screen-recorder"
              className="px-3 py-1.5 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-800 transition-colors flex items-center gap-1.5"
            >
              <MonitorPlay className="w-3.5 h-3.5 text-indigo-400" /> {t('hero.screenRecorder')}
            </Link>
          </div>
        </div>
      </section>

      {/* Tools Catalog / Bento Explorer */}
      <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        {/* Filter controls */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-8">
          {/* Category Tabs */}
          <div className="flex items-center gap-1 p-1 bg-zinc-900/90 rounded-2xl border border-zinc-800 overflow-x-auto max-w-full no-scrollbar">
            <button
              onClick={() => setSelectedCategory('all')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {t('common.all')}
            </button>
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  selectedCategory === cat.id
                    ? 'bg-zinc-800 text-white shadow-sm'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {lang === 'es' ? cat.titleEs : cat.title}
              </button>
            ))}
          </div>

          {/* Quick search input */}
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={lang === 'es' ? 'Buscar entre 40+ herramientas...' : 'Search across 40+ tools...'}
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        {/* Tools Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredTools.map((tool) => {
            const toolName = lang === 'es' ? tool.nameEs : tool.name;
            const toolDesc = lang === 'es' ? tool.descriptionEs : tool.description;

            return (
              <Link
                key={tool.id}
                href={tool.path}
                className="group relative glass-panel rounded-2xl p-5 border border-zinc-800/80 hover:border-zinc-700 hover:bg-zinc-900/80 transition-all duration-200 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between mb-4">
                    <div
                      className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-105 duration-200 ${
                        tool.category === 'video'
                          ? 'bg-purple-500/10 text-purple-400 border border-purple-500/30'
                          : tool.category === 'audio'
                          ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                          : tool.category === 'pdf'
                          ? 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                          : tool.category === 'converters'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                          : 'bg-blue-500/10 text-blue-400 border border-blue-500/30'
                      }`}
                    >
                      {getToolIcon(tool.icon)}
                    </div>

                    {tool.badge && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                        {tool.badge}
                      </span>
                    )}
                  </div>

                  <h3 className="font-bold text-white text-base mb-1.5 group-hover:text-indigo-300 transition-colors">
                    {toolName}
                  </h3>
                  <p className="text-xs text-zinc-400 leading-relaxed mb-4">{toolDesc}</p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-zinc-850/80 text-xs text-zinc-500 group-hover:text-indigo-400">
                  <span className="capitalize font-mono text-[11px]">{tool.category}</span>
                  <span className="flex items-center gap-1 font-semibold group-hover:translate-x-1 transition-transform">
                    {t('common.open')} <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Value Proposition Grid */}
      <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 border-t border-zinc-800/60">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="glass-panel p-6 rounded-3xl border border-zinc-800">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-4">
              <Lock className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">{t('feature.privacyTitle')}</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">{t('feature.privacyDesc')}</p>
          </div>

          <div className="glass-panel p-6 rounded-3xl border border-zinc-800">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400 mb-4">
              <Zap className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">{t('feature.speedTitle')}</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">{t('feature.speedDesc')}</p>
          </div>

          <div className="glass-panel p-6 rounded-3xl border border-zinc-800">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400 mb-4">
              <Sparkles className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">{t('feature.chainTitle')}</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">{t('feature.chainDesc')}</p>
          </div>
        </div>
      </section>
    </div>
  );
}
