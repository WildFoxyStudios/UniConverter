'use client';

import React from 'react';
import Link from 'next/link';
import { CATEGORIES, getToolsByCategory } from '@/lib/tools-registry';
import { useI18n } from '@/lib/i18n/context';
import { AppIcon } from '@/components/shared/AppIcon';

export function Footer() {
  const { lang } = useI18n();
  const es = lang === 'es';

  return (
    <footer className="mt-24 border-t border-zinc-850 text-sm">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Link prefetch={false} href="/" className="inline-flex items-center gap-2.5">
              <AppIcon className="h-6 w-6" withShadow={false} />
              <span className="font-semibold tracking-tight text-zinc-50">UniConverter</span>
            </Link>
            <p className="mt-4 max-w-xs leading-relaxed text-zinc-500">
              {es
                ? 'Herramientas de video, audio, PDF e imagen que se ejecutan por completo en tu navegador.'
                : 'Video, audio, PDF and image tools that run entirely in your browser.'}
            </p>
          </div>

          <nav className="grid grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-3 sm:gap-y-8 lg:col-span-8 lg:grid-cols-5" aria-label="Footer">
            {CATEGORIES.map((cat) => (
              <div key={cat.id}>
                <p className="eyebrow sm:mb-3 max-sm:font-sans max-sm:text-sm max-sm:normal-case max-sm:tracking-normal max-sm:text-zinc-300">
                  <Link prefetch={false} href={`/${cat.id}`} className="transition-colors hover:text-zinc-200">
                    {es ? cat.titleEs.replace('Herramientas de ', '') : cat.title.replace(' Tools', '')}
                  </Link>
                </p>
                <ul className="hidden space-y-2 sm:block">
                  {getToolsByCategory(cat.id)
                    .slice(0, 6)
                    .map((tool) => (
                      <li key={tool.id}>
                        <Link prefetch={false} href={tool.path} className="block text-[13px] leading-snug text-zinc-400 transition-colors hover:text-zinc-50">
                          {es ? tool.nameEs : tool.name}
                        </Link>
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="mt-14 flex flex-col gap-3 border-t border-zinc-850 pt-6 text-xs text-zinc-500 md:flex-row md:items-center md:justify-between">
          <p>
            © {new Date().getFullYear()} Wildfoxy Studios.{' '}
            {es ? 'Creado por' : 'Built by'} Sandy Javier Echevarria Montenegro.
          </p>
        </div>
      </div>
    </footer>
  );
}
