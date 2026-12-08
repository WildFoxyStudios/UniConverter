'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Search, X, CornerDownLeft } from 'lucide-react';
import { TOOLS, ToolItem } from '@/lib/tools-registry';
import { useI18n } from '@/lib/i18n/context';
import { ToolIcon, CATEGORY_ORDER, CATEGORY_SHORT } from '@/components/shared/ToolIcon';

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

  const filters = [
    { id: 'all' as const, label: lang === 'es' ? 'Todas' : 'All', count: TOOLS.length },
    ...CATEGORY_ORDER.map((id) => ({
      id,
      label: lang === 'es' ? CATEGORY_SHORT[id].es : CATEGORY_SHORT[id].en,
      count: TOOLS.filter((t) => t.category === id).length,
    })),
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 px-4 pt-[12vh] backdrop-blur-[2px] animate-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={lang === 'es' ? 'Buscar herramientas' : 'Search tools'}
        className="flex max-h-[70vh] w-full max-w-xl flex-col overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-zinc-850 px-4">
          <Search className="h-4 w-4 shrink-0 text-zinc-500" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder={lang === 'es' ? 'Busca una herramienta o un formato' : 'Search for a tool or a format'}
            className="h-12 w-full bg-transparent text-sm text-zinc-50 placeholder-zinc-500 focus:outline-none"
          />
          {query && (
            <button onClick={() => setQuery('')} className="rounded p-1 text-zinc-500 hover:text-zinc-200" aria-label="Clear">
              <X className="h-4 w-4" />
            </button>
          )}
          <kbd className="kbd hidden sm:inline-flex">esc</kbd>
        </div>

        <div className="no-scrollbar flex items-center gap-1 overflow-x-auto border-b border-zinc-850 px-3 py-2">
          {filters.map((cat) => (
            <button
              key={cat.id}
              onClick={() => {
                setCategoryFilter(cat.id);
                setSelectedIndex(0);
              }}
              className={`flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1 text-xs transition-colors cursor-pointer ${
                categoryFilter === cat.id ? 'bg-zinc-850 text-zinc-50' : 'text-zinc-500 hover:text-zinc-200'
              }`}
            >
              {cat.label}
              <span className="font-mono text-[10px] text-zinc-600">{cat.count}</span>
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-1.5" role="listbox">
          {filteredTools.length === 0 ? (
            <div className="px-4 py-12 text-center">
              <p className="text-sm text-zinc-300">
                {lang === 'es' ? `Sin resultados para “${query}”` : `No results for “${query}”`}
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                {lang === 'es' ? 'Prueba con “mp4”, “unir” o “comprimir”.' : 'Try “mp4”, “merge” or “compress”.'}
              </p>
            </div>
          ) : (
            filteredTools.map((tool, idx) => {
              const isSelected = idx === selectedIndex;
              const title = lang === 'es' ? tool.nameEs : tool.name;
              const desc = lang === 'es' ? tool.descriptionEs : tool.description;

              return (
                <div
                  key={tool.id}
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => navigateToTool(tool.path)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`flex cursor-pointer items-center gap-3 rounded-md px-2.5 py-2 transition-colors ${
                    isSelected ? 'bg-zinc-900' : ''
                  }`}
                >
                  <span className={`shrink-0 ${isSelected ? 'text-indigo-400' : 'text-zinc-500'}`}>
                    <ToolIcon name={tool.icon} className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-zinc-100">{title}</span>
                    <span className="block truncate text-xs text-zinc-500">{desc}</span>
                  </div>
                  <span className="hidden shrink-0 font-mono text-[10px] uppercase tracking-wider text-zinc-600 sm:inline">
                    {lang === 'es' ? CATEGORY_SHORT[tool.category].es : CATEGORY_SHORT[tool.category].en}
                  </span>
                  <CornerDownLeft className={`h-3.5 w-3.5 shrink-0 ${isSelected ? 'text-zinc-400' : 'text-transparent'}`} />
                </div>
              );
            })
          )}
        </div>

        <div className="flex items-center gap-4 border-t border-zinc-850 px-4 py-2 font-mono text-[10px] text-zinc-500">
          <span className="flex items-center gap-1.5"><kbd className="kbd">↑↓</kbd>{lang === 'es' ? 'navegar' : 'navigate'}</span>
          <span className="flex items-center gap-1.5"><kbd className="kbd">↵</kbd>{lang === 'es' ? 'abrir' : 'open'}</span>
          <span className="ml-auto tabular-nums">{filteredTools.length} / {TOOLS.length}</span>
        </div>
      </div>
    </div>
  );
}
