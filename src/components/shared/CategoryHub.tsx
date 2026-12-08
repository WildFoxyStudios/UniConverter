'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { CATEGORIES, getToolsByCategory, ToolCategory } from '@/lib/tools-registry';
import { useI18n } from '@/lib/i18n/context';
import { ToolIcon, CategoryIcon, CATEGORY_ORDER } from '@/components/shared/ToolIcon';

/** Index page for one tool category: editorial heading plus a hairline tool grid. */
export function CategoryHub({ category }: { category: ToolCategory }) {
  const { lang } = useI18n();
  const es = lang === 'es';
  const tools = getToolsByCategory(category);
  const cat = CATEGORIES.find((c) => c.id === category);
  const index = CATEGORY_ORDER.indexOf(category) + 1;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
      <header className="mb-10 grid gap-6 border-b border-zinc-850 pb-10 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-8">
          <p className="eyebrow mb-5 flex items-center gap-2">
            <CategoryIcon category={category} className="h-3.5 w-3.5" />
            <span className="tabular-nums">0{index}</span>
            <span className="text-zinc-700">/</span>
            <span>
              {tools.length} {es ? 'herramientas' : 'tools'}
            </span>
          </p>
          <h1 className="display text-5xl text-zinc-50 sm:text-6xl">{es ? cat?.titleEs : cat?.title}</h1>
        </div>
        <p className="max-w-md text-sm leading-relaxed text-zinc-400 lg:col-span-4 lg:justify-self-end">
          {es ? cat?.descriptionEs : cat?.description}
        </p>
      </header>

      <div className="hairline-grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
        {tools.map((tool) => (
          <Link
            key={tool.id}
            href={tool.path}
            className="group relative flex min-h-[9.5rem] flex-col gap-8 p-5 transition-colors duration-150 hover:!bg-zinc-900 sm:p-6"
          >
            <div className="flex items-start justify-between">
              <span className="flex h-9 w-9 items-center justify-center rounded-md border border-zinc-800 text-zinc-400 transition-colors group-hover:border-zinc-700 group-hover:text-indigo-400">
                <ToolIcon name={tool.icon} className="h-[18px] w-[18px]" />
              </span>
              <span className="flex items-center gap-3">
                {tool.badge && (
                  <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">{tool.badge}</span>
                )}
                <ArrowUpRight className="h-4 w-4 text-zinc-700 transition-colors group-hover:text-zinc-200" />
              </span>
            </div>
            <div>
              <h2 className="text-[15px] font-medium text-zinc-50">{es ? tool.nameEs : tool.name}</h2>
              <p className="mt-1.5 line-clamp-2 text-[13px] leading-snug text-zinc-500">
                {es ? tool.descriptionEs : tool.description}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
