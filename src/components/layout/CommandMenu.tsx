'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Search, X, Sparkles, ArrowRight, Video, Music, FileText, Repeat, ShieldCheck, Film } from 'lucide-react';
import { TOOLS, ToolItem } from '@/lib/tools-registry';
import { useI18n } from '@/lib/i18n/context';
import { AppIcon } from '@/components/shared/AppIcon';

interface CommandMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

type CategoryFilter = 'all' | 'video' | 'audio' | 'pdf' | 'converters' | 'utilities';

export function CommandMenu({ isOpen, onClose }: CommandMenuProps) {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const { lang } = useI18n();

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setQuery('');
      setCategoryFilter('all');
      setSelectedIndex(0);
    }
  }, [isOpen]);

  const filteredTools = TOOLS.filter((tool) => {
    if (categoryFilter !== 'all' && tool.category !== categoryFilter) {
      return false;
    }
    const q = query.toLowerCase().trim();
    if (!q) return true;
    return (
      tool.name.toLowerCase().includes(q) ||
      tool.nameEs.toLowerCase().includes(q) ||
      tool.description.toLowerCase().includes(q) ||
      tool.descriptionEs.toLowerCase().includes(q) ||
      tool.keywords.some((k) => k.toLowerCase().includes(q))
    );
  });

  // Keyboard navigation inside modal
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (filteredTools.length > 0 ? (prev + 1) % filteredTools.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) =>
          filteredTools.length > 0 ? (prev - 1 + filteredTools.length) % filteredTools.length : 0
        );
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (filteredTools[selectedIndex]) {
          navigateToTool(filteredTools[selectedIndex].path);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, selectedIndex, filteredTools]);

  const navigateToTool = (path: string) => {
    onClose();
    router.push(path);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-20 px-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="glass-panel w-full max-w-2xl rounded-3xl border border-zinc-700/80 shadow-2xl overflow-hidden flex flex-col max-h-[80vh] bg-zinc-950/95"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search input header */}
        <div className="flex items-center px-4 sm:px-5 py-3.5 border-b border-zinc-800 gap-3">
          <Search className="w-5 h-5 text-indigo-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder={
              lang === 'es'
                ? `Buscar entre las ${TOOLS.length} herramientas (cortar video, unir pdf, conversor)...`
                : `Search ${TOOLS.length} multimedia tools (trim video, merge pdf, converter)...`
            }
            className="w-full bg-transparent text-white placeholder-zinc-500 text-sm focus:outline-none"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="p-1 rounded-md text-zinc-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <kbd className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-mono text-zinc-400 bg-zinc-800 border border-zinc-700 rounded">
            ESC
          </kbd>
        </div>

        {/* Category Pills Strip */}
        <div className="flex items-center gap-1.5 px-4 py-2 border-b border-zinc-800/80 bg-zinc-900/40 overflow-x-auto text-xs no-scrollbar">
          {(
            [
              { id: 'all', label: lang === 'es' ? 'Todas' : 'All', count: TOOLS.length },
              { id: 'video', label: 'Video', count: 18 },
              { id: 'audio', label: 'Audio', count: 10 },
              { id: 'pdf', label: 'PDF', count: 16 },
              { id: 'converters', label: lang === 'es' ? 'Convertidores' : 'Converters', count: 1 },
              { id: 'utilities', label: lang === 'es' ? 'Utilidades' : 'Utilities', count: 2 },
            ] as const
          ).map((cat) => (
            <button
              key={cat.id}
              onClick={() => {
                setCategoryFilter(cat.id);
                setSelectedIndex(0);
              }}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                categoryFilter === cat.id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-zinc-400 hover:text-white hover:bg-zinc-800/60'
              }`}
            >
              {cat.label} ({cat.count})
            </button>
          ))}
        </div>

        {/* Results list */}
        <div className="overflow-y-auto p-2 space-y-1 flex-1">
          {filteredTools.length === 0 ? (
            <div className="py-12 text-center text-sm text-zinc-500">
              {lang === 'es'
                ? `No se encontraron herramientas para "${query}"`
                : `No tools found matching "${query}"`}
            </div>
          ) : (
            filteredTools.map((tool, idx) => {
              const isSelected = idx === selectedIndex;
              const title = lang === 'es' ? tool.nameEs : tool.name;
              const desc = lang === 'es' ? tool.descriptionEs : tool.description;

              return (
                <div
                  key={tool.id}
                  onClick={() => navigateToTool(tool.path)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`flex items-center justify-between p-3 rounded-2xl cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-indigo-600/20 text-white border border-indigo-500/40 shadow-sm'
                      : 'text-zinc-300 hover:bg-zinc-800/60 border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0 pr-2">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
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
                      {tool.category === 'video' && <Video className="w-4 h-4" />}
                      {tool.category === 'audio' && <Music className="w-4 h-4" />}
                      {tool.category === 'pdf' && <FileText className="w-4 h-4" />}
                      {tool.category === 'converters' && <Repeat className="w-4 h-4" />}
                      {tool.category === 'utilities' && <ShieldCheck className="w-4 h-4" />}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold truncate">{title}</span>
                        {tool.badge && (
                          <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 shrink-0">
                            {tool.badge}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-zinc-400 truncate">{desc}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-zinc-500 shrink-0">
                    <span className="capitalize hidden sm:inline">{tool.category}</span>
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer shortcuts */}
        <div className="px-4 py-2.5 bg-zinc-950/80 border-t border-zinc-800 text-[11px] text-zinc-500 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span>{lang === 'es' ? '↑↓ para navegar' : '↑↓ to navigate'}</span>
            <span>{lang === 'es' ? '↵ para seleccionar' : '↵ to select'}</span>
            <span>{lang === 'es' ? 'ESC para cerrar' : 'ESC to close'}</span>
          </div>
          <span className="text-indigo-400 font-medium flex items-center gap-1.5">
            <AppIcon className="w-3.5 h-3.5" withShadow={false} />
            <span>{lang === 'es' ? `${TOOLS.length} Herramientas Locales` : `${TOOLS.length} Local Tools`}</span>
          </span>
        </div>
      </div>
    </div>
  );
}
