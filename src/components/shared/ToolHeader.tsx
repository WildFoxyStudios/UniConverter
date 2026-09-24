'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Shield, Zap, Sparkles } from 'lucide-react';
import { ToolCategory, TOOLS } from '@/lib/tools-registry';

interface ToolHeaderProps {
  title: string;
  description: string;
  category: ToolCategory;
  categoryName: string;
  currentToolId: string;
}

export function ToolHeader({
  title,
  description,
  category,
  categoryName,
  currentToolId,
}: ToolHeaderProps) {
  const siblingTools = TOOLS.filter((t) => t.category === category && t.id !== currentToolId);

  return (
    <div className="w-full max-w-5xl mx-auto mb-8">
      {/* Navigation breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-zinc-400 mb-4">
        <Link href="/" className="hover:text-zinc-200 transition-colors flex items-center gap-1">
          <ArrowLeft className="w-3.5 h-3.5" />
          Inicio
        </Link>
        <span>/</span>
        <Link href={`/${category}`} className="hover:text-zinc-200 capitalize transition-colors">
          {categoryName}
        </Link>
        <span>/</span>
        <span className="text-zinc-200 font-medium">{title}</span>
      </div>

      {/* Main Title & Badges */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-zinc-800/80">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">{title}</h1>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Shield className="w-3 h-3" />
              Privado
            </span>
          </div>
          <p className="text-sm text-zinc-400 max-w-2xl">{description}</p>
        </div>
      </div>

      {/* Sibling tools carousel pill bar */}
      {siblingTools.length > 0 && (
        <div className="flex items-center gap-2 pt-4 overflow-x-auto no-scrollbar pb-1 text-xs">
          <span className="text-zinc-500 flex items-center gap-1 flex-shrink-0 font-medium">
            <Sparkles className="w-3 h-3 text-indigo-400" />
            Más de {categoryName}:
          </span>
          {siblingTools.slice(0, 6).map((sibling) => (
            <Link
              key={sibling.id}
              href={sibling.path}
              className="flex-shrink-0 px-3 py-1 rounded-lg bg-zinc-900/60 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-800 transition-colors"
            >
              {sibling.name}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
