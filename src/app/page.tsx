'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Search, X } from 'lucide-react';
import { SmartDropzone } from '@/components/shared/SmartDropzone';
import { CATEGORIES, TOOLS, ToolCategory, ToolItem } from '@/lib/tools-registry';
import { useI18n } from '@/lib/i18n/context';
import { ToolIcon, CATEGORY_SHORT } from '@/components/shared/ToolIcon';

function ToolCell({ tool, lang, showCategory = false }: { tool: ToolItem; lang: string; showCategory?: boolean }) {
  const name = lang === 'es' ? tool.nameEs : tool.name;
  const desc = lang === 'es' ? tool.descriptionEs : tool.description;
  const cat = CATEGORY_SHORT[tool.category];

  return (
    <Link
      href={tool.path}
      className="group relative flex gap-3.5 p-4 sm:p-5 transition-colors duration-150 hover:!bg-zinc-900 focus-visible:!bg-zinc-900 focus-visible:outline-none"
    >
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-zinc-800 text-zinc-400 transition-colors group-hover:border-zinc-700 group-hover:text-indigo-400">
        <ToolIcon name={tool.icon} className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate text-sm font-medium text-zinc-100">{name}</span>
          {tool.badge && (
            <span className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              {tool.badge}
            </span>
          )}
        </span>
        <span className="mt-1 line-clamp-2 block text-[13px] leading-snug text-zinc-500">{desc}</span>
        {showCategory && (
          <span className="mt-2 block font-mono text-[10px] uppercase tracking-wider text-zinc-600">
            {lang === 'es' ? cat.es : cat.en}
          </span>
        )}
      </span>
      <ArrowUpRight className="absolute right-4 top-4 h-3.5 w-3.5 text-zinc-600 opacity-0 transition-all duration-150 group-hover:opacity-100 group-hover:text-zinc-300" />
    </Link>
  );
}

export default function HomePage() {
  const [selectedCategory, setSelectedCategory] = useState<ToolCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const { lang, t } = useI18n();

  const query = searchQuery.toLowerCase().trim();

  const filteredTools = useMemo(
    () =>
      TOOLS.filter((tool) => {
        const matchesCat = selectedCategory === 'all' || tool.category === selectedCategory;
        if (!query) return matchesCat;
        const matchesQuery =
          tool.name.toLowerCase().includes(query) ||
          tool.nameEs.toLowerCase().includes(query) ||
          tool.description.toLowerCase().includes(query) ||
          tool.descriptionEs.toLowerCase().includes(query) ||
          tool.keywords.some((k) => k.toLowerCase().includes(query));
        return matchesCat && matchesQuery;
      }),
    [selectedCategory, query]
  );

  const grouped = selectedCategory === 'all' && !query;

  const shortcuts = [
    { href: '/video/trim', label: t('hero.trimVideo') },
    { href: '/audio/cutter', label: t('hero.audioCutter') },
    { href: '/pdf/merge', label: t('hero.mergePdf') },
    { href: '/video/screen-recorder', label: t('hero.screenRecorder') },
  ];

  const principles = [
    { title: t('feature.privacyTitle'), desc: t('feature.privacyDesc') },
    { title: t('feature.speedTitle'), desc: t('feature.speedDesc') },
    { title: t('feature.chainTitle'), desc: t('feature.chainDesc') },
  ];

  return (
    <div className="w-full">
      {/* Hero */}
      <section className="border-b border-zinc-850">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 pb-14 pt-12 sm:px-6 md:pt-20 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:pb-20">
          <div className="lg:col-span-6 xl:col-span-7 flex flex-col">
            <p className="eyebrow mb-6 flex items-center gap-2">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-indigo-500" aria-hidden="true" />
              {t('hero.badge')}
            </p>

            <h1 className="display text-[2.75rem] text-zinc-50 sm:text-6xl xl:text-[5.25rem]">
              {t('hero.title1')} <em className="italic text-indigo-400">{t('hero.title2')}</em>{' '}
              {t('hero.title3')}
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-zinc-400 sm:text-lg">
              {t('hero.subtitle')}
            </p>

            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-6 border-t border-zinc-850 pt-6">
              <div>
                <dt className="eyebrow">{lang === 'es' ? 'Herramientas' : 'Tools'}</dt>
                <dd className="mt-1 font-mono text-xl text-zinc-100 tabular-nums">{TOOLS.length}</dd>
              </div>
              <div>
                <dt className="eyebrow">{lang === 'es' ? 'Subidas' : 'Uploads'}</dt>
                <dd className="mt-1 font-mono text-xl text-zinc-100 tabular-nums">0 B</dd>
              </div>
              <div>
                <dt className="eyebrow">{lang === 'es' ? 'Cuenta' : 'Account'}</dt>
                <dd className="mt-1 font-mono text-xl text-zinc-100">{lang === 'es' ? 'No' : 'None'}</dd>
              </div>
            </dl>
          </div>

          <div className="lg:col-span-6 xl:col-span-5 flex flex-col gap-5 lg:pt-2">
            <SmartDropzone title={t('hero.dropzoneTitle')} subtitle={t('hero.dropzoneSubtitle')} icon="universal" />

            <div>
              <p className="eyebrow mb-2">{t('hero.shortcuts')}</p>
              <ul className="divide-y divide-zinc-850 border-y border-zinc-850">
                {shortcuts.map((s) => (
                  <li key={s.href}>
                    <Link
                      href={s.href}
                      className="group flex items-center justify-between py-2.5 text-sm text-zinc-300 transition-colors hover:text-zinc-50"
                    >
                      <span>{s.label}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-zinc-600 transition-all duration-150 group-hover:translate-x-0.5 group-hover:text-indigo-400" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Catalog */}
      <section id="tools" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="mb-8 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="eyebrow mb-3">{lang === 'es' ? 'Índice' : 'Index'}</p>
            <h2 className="text-2xl font-semibold tracking-tight text-zinc-50 sm:text-3xl">
              {lang === 'es' ? 'Todas las herramientas' : 'Every tool, one place'}
            </h2>
          </div>

          <div className="relative w-full lg:w-80">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={lang === 'es' ? `Buscar en ${TOOLS.length} herramientas` : `Search ${TOOLS.length} tools`}
              aria-label={lang === 'es' ? 'Buscar herramientas' : 'Search tools'}
              className="h-10 w-full rounded-lg border border-zinc-800 bg-zinc-950 pl-9 pr-9 text-sm text-zinc-100 placeholder-zinc-500 transition-colors focus:border-zinc-600 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label={lang === 'es' ? 'Limpiar búsqueda' : 'Clear search'}
                className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-zinc-500 hover:text-zinc-200 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Category filter */}
        <div role="tablist" aria-label={lang === 'es' ? 'Categorías' : 'Categories'} className="no-scrollbar -mx-4 mb-8 flex overflow-x-auto border-b border-zinc-850 px-4 sm:mx-0 sm:px-0">
          {[{ id: 'all' as const, label: lang === 'es' ? 'Todas' : 'All', count: TOOLS.length }, ...CATEGORIES.map((c) => ({ id: c.id, label: lang === 'es' ? CATEGORY_SHORT[c.id].es : CATEGORY_SHORT[c.id].en, count: TOOLS.filter((x) => x.category === c.id).length }))].map((tab) => {
            const active = selectedCategory === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(tab.id)}
                className={`relative -mb-px flex shrink-0 items-center gap-2 border-b px-3 py-3 text-sm transition-colors cursor-pointer first:pl-0 ${
                  active ? 'border-indigo-500 text-zinc-50' : 'border-transparent text-zinc-500 hover:text-zinc-200'
                }`}
              >
                {tab.label}
                <span className={`font-mono text-[11px] tabular-nums ${active ? 'text-zinc-400' : 'text-zinc-600'}`}>{tab.count}</span>
              </button>
            );
          })}
        </div>

        {filteredTools.length === 0 ? (
          <div className="flex flex-col items-start gap-4 rounded-xl border border-dashed border-zinc-800 px-6 py-14 sm:items-center sm:text-center">
            <p className="text-base font-medium text-zinc-100">
              {lang === 'es' ? `Nada coincide con “${searchQuery}”` : `Nothing matches “${searchQuery}”`}
            </p>
            <p className="max-w-sm text-sm text-zinc-500">
              {lang === 'es'
                ? 'Prueba con un formato (mp4, pdf, png) o una acción (cortar, unir, comprimir).'
                : 'Try a format (mp4, pdf, png) or an action (trim, merge, compress).'}
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('all');
              }}
              className="btn btn-secondary"
            >
              {lang === 'es' ? 'Ver todas' : 'Show all tools'}
            </button>
          </div>
        ) : grouped ? (
          <div className="space-y-14">
            {CATEGORIES.map((cat, i) => {
              const tools = TOOLS.filter((x) => x.category === cat.id);
              return (
                <div key={cat.id} className="grid gap-6 lg:grid-cols-12">
                  <div className="lg:col-span-3">
                    <div className="lg:sticky lg:top-24">
                      <p className="font-mono text-[11px] text-zinc-600 tabular-nums">0{i + 1}</p>
                      <h3 className="mt-1 text-lg font-semibold text-zinc-50">{lang === 'es' ? cat.titleEs : cat.title}</h3>
                      <p className="mt-2 max-w-xs text-sm leading-relaxed text-zinc-500">
                        {lang === 'es' ? cat.descriptionEs : cat.description}
                      </p>
                      <Link
                          href={`/${cat.id}`}
                          className="mt-4 inline-flex items-center gap-1.5 text-sm text-zinc-300 transition-colors hover:text-indigo-400"
                        >
                          {lang === 'es' ? 'Ver la sección' : 'Open section'}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                    </div>
                  </div>
                  <div className="hairline-grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 lg:col-span-9">
                    {tools.map((tool) => (
                      <ToolCell key={tool.id} tool={tool} lang={lang} />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <>
            <p className="mb-4 font-mono text-[11px] text-zinc-500" aria-live="polite">
              {filteredTools.length} {lang === 'es' ? 'resultados' : filteredTools.length === 1 ? 'result' : 'results'}
            </p>
            <div className="hairline-grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredTools.map((tool) => (
                <ToolCell key={tool.id} tool={tool} lang={lang} showCategory={selectedCategory === 'all'} />
              ))}
            </div>
          </>
        )}
      </section>

      {/* Principles */}
      <section className="border-t border-zinc-850">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-3 lg:px-8 lg:py-20">
          {principles.map((p, i) => (
            <div key={p.title} className="border-t border-zinc-800 pt-5">
              <p className="font-mono text-[11px] text-indigo-400 tabular-nums">0{i + 1}</p>
              <h3 className="mt-3 text-base font-semibold text-zinc-50">{p.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-500">{p.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
