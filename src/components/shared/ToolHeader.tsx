'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronRight, ShieldCheck } from 'lucide-react';
import { ToolCategory, TOOLS, CATEGORIES } from '@/lib/tools-registry';
import { useI18n } from '@/lib/i18n/context';

interface ToolHeaderProps {
  title: string;
  description: string;
  category: ToolCategory;
  categoryName: string;
  currentToolId: string;
}

export function ToolHeader({
  title: titleProp,
  description: descriptionProp,
  category,
  categoryName,
  currentToolId,
}: ToolHeaderProps) {
  const { lang } = useI18n();
  const es = lang === 'es';
  // The registry is the single source of truth for names, so every tool reads
  // in the language picked in the header even when a page passes one string.
  const tool = TOOLS.find((t) => t.id === currentToolId);
  const title = tool ? (es ? tool.nameEs : tool.name) : titleProp;
  const description = tool ? (es ? tool.descriptionEs : tool.description) : descriptionProp;
  const siblingTools = TOOLS.filter((t) => t.category === category && t.id !== currentToolId);
  const cat = CATEGORIES.find((c) => c.id === category);
  const crumb = cat ? (es ? cat.titleEs : cat.title) : categoryName;

  return (
    <div className="mx-auto mb-8 w-full max-w-5xl">
      <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-1.5 text-xs text-zinc-500">
        <Link href="/" className="transition-colors hover:text-zinc-200">
          {es ? 'Inicio' : 'Home'}
        </Link>
        <ChevronRight className="h-3 w-3 text-zinc-700" />
        <Link href={`/${category}`} className="transition-colors hover:text-zinc-200">
          {crumb}
        </Link>
        <ChevronRight className="h-3 w-3 text-zinc-700" />
        <span className="truncate text-zinc-300" aria-current="page">
          {title}
        </span>
      </nav>

      <div className="flex flex-col gap-4 border-b border-zinc-850 pb-6 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-50 sm:text-[2rem] sm:leading-tight">{title}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-400">{description}</p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 font-mono text-[11px] text-zinc-500">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" strokeWidth={1.75} />
          {es ? 'Se procesa en tu dispositivo' : 'Runs on your device'}
        </span>
      </div>

      {siblingTools.length > 0 && (
        <div className="no-scrollbar flex items-center gap-1 overflow-x-auto pt-3 text-xs">
          <span className="eyebrow mr-2 shrink-0">{es ? 'Relacionadas' : 'Related'}</span>
          {siblingTools.slice(0, 6).map((sibling) => (
            <Link
              key={sibling.id}
              href={sibling.path}
              className="shrink-0 rounded-md px-2 py-1 text-zinc-400 transition-colors hover:bg-zinc-900 hover:text-zinc-50"
            >
              {es ? sibling.nameEs : sibling.name}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
