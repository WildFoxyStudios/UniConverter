import React from 'react';
import {
  Activity, Archive, AudioLines, AudioWaveform, Barcode, Binary, Camera, Crop, Eraser, EyeOff,
  FileAudio, FileCode, FileJson, FilePlus, FileSpreadsheet, FileText, FileUp, FileVideo, Film,
  FlipHorizontal, Gauge, GitCompare, Globe, Hash, Image, ImagePlus, KeyRound, Layers, LayoutGrid,
  Lock, Maximize, Mic, MicOff, Minimize2, MonitorPlay, Music, Palette, PenTool, QrCode, Radio,
  Repeat, RotateCcw, RotateCw, Scissors, ShieldCheck, Sliders, Sparkles, Speech, Split, Stamp,
  Subtitles, Table, Type, Unlock, Video, Volume2, Wand2, Wrench,
  type LucideIcon,
} from 'lucide-react';
import type { ToolCategory } from '@/lib/tools-registry';

const ICONS: Record<string, LucideIcon> = {
  Activity, Archive, AudioLines, AudioWaveform, Barcode, Binary, Camera, Crop, Eraser, EyeOff,
  FileAudio, FileCode, FileJson, FilePlus, FileSpreadsheet, FileText, FileUp, FileVideo, Film,
  FlipHorizontal, Gauge, GitCompare, Globe, Hash, Image, ImagePlus, KeyRound, Layers, LayoutGrid,
  Lock, Maximize, Mic, MicOff, Minimize2, MonitorPlay, Music, Palette, PenTool, QrCode, Radio,
  Repeat, RotateCcw, RotateCw, Scissors, ShieldCheck, Sliders, Sparkles, Speech, Split, Stamp,
  Subtitles, Table, Type, Unlock, Video, Volume2, Wand2,
};

/** Renders the lucide icon named in the tool registry. */
export function ToolIcon({ name, className = 'w-4 h-4' }: { name: string; className?: string }) {
  const Icon = ICONS[name] ?? Wrench;
  return <Icon className={className} strokeWidth={1.75} aria-hidden="true" />;
}

export const CATEGORY_ICON: Record<ToolCategory, LucideIcon> = {
  video: Film,
  audio: AudioWaveform,
  pdf: FileText,
  converters: Repeat,
  utilities: Wrench,
};

export const CATEGORY_ORDER: ToolCategory[] = ['video', 'audio', 'pdf', 'converters', 'utilities'];

export const CATEGORY_SHORT: Record<ToolCategory, { en: string; es: string }> = {
  video: { en: 'Video', es: 'Video' },
  audio: { en: 'Audio', es: 'Audio' },
  pdf: { en: 'PDF', es: 'PDF' },
  converters: { en: 'Converters', es: 'Conversores' },
  utilities: { en: 'Utilities', es: 'Utilidades' },
};

export function CategoryIcon({ category, className = 'w-4 h-4' }: { category: ToolCategory; className?: string }) {
  const Icon = CATEGORY_ICON[category];
  return <Icon className={className} strokeWidth={1.75} aria-hidden="true" />;
}
