'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Search, MonitorPlay, Menu, X, ChevronDown, Clock } from 'lucide-react';
import dynamic from 'next/dynamic';
import { CATEGORIES, getToolsByCategory, TOOLS } from '@/lib/tools-registry';
import { useI18n } from '@/lib/i18n/context';
import { AppIcon } from '@/components/shared/AppIcon';
import { ToolIcon, CategoryIcon, CATEGORY_SHORT } from '@/components/shared/ToolIcon';

// Loaded on first open so the tool registry search and history UI stay out of the initial bundle.
const CommandMenu = dynamic(() => import('./CommandMenu').then((m) => m.CommandMenu), { ssr: false });
const HistoryModal = dynamic(() => import('./HistoryModal').then((m) => m.HistoryModal), { ssr: false });

const ThemeToggle = dynamic(
  () => import('./ThemeToggle').then((m) => m.ThemeToggle),
  {
    ssr: false,
    loading: () => (
      <div className="h-8 w-8 shrink-0" />
    ),
  }
);

const PwaInstallButton = dynamic(
  () => import('@/components/pwa/PwaManager').then((m) => m.PwaInstallButton),
  { ssr: false }
);

export function Header() {
  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();
  const { lang, setLang, t } = useI18n();

  // Listen for global Cmd+K or Ctrl+K shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Fetch the palette code once the page is idle so the first tap opens it instantly
  useEffect(() => {
    const preload = () => {
      void import('./CommandMenu');
    };
    if ('requestIdleCallback' in window) {
      const id = window.requestIdleCallback(preload, { timeout: 4000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(preload, 2500);
    return () => clearTimeout(id);
  }, []);

  const [expandedCategory, setExpandedCategory] = useState<string | null>('video');

  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  const [prevPathname, setPrevPathname] = useState(pathname);
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setActiveDropdown(null);
    setMobileMenuOpen(false);
  }

  const navLabel = (id: keyof typeof CATEGORY_SHORT) => (lang === 'es' ? CATEGORY_SHORT[id].es : CATEGORY_SHORT[id].en);

  return (
    <>
      <header suppressHydrationWarning className="sticky top-0 z-40 w-full border-b border-zinc-850 bg-zinc-950/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-8">
            {/* Logo */}
            <Link prefetch={false} href="/" className="flex shrink-0 items-center gap-2.5" aria-label="UniConverter">
              <AppIcon className="h-7 w-7" withShadow={false} />
              <span className="text-[15px] font-semibold tracking-tight text-zinc-50">UniConverter</span>
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden items-center lg:flex" aria-label={lang === 'es' ? 'Principal' : 'Primary'}>
              {CATEGORIES.map((cat) => {
                const tools = getToolsByCategory(cat.id);
                const isOpen = activeDropdown === cat.id;
                const isActive = pathname.startsWith(`/${cat.id}`);

                return (
                  <div
                    key={cat.id}
                    className="relative"
                    onMouseEnter={() => setActiveDropdown(cat.id)}
                    onMouseLeave={() => setActiveDropdown(null)}
                  >
                    <Link prefetch={false}
                      href={`/${cat.id}`}
                      aria-current={isActive ? 'page' : undefined}
                      className={`relative flex h-14 items-center gap-1 px-3 text-[13px] transition-colors ${
                        isActive ? 'text-zinc-50' : 'text-zinc-400 hover:text-zinc-50'
                      }`}
                    >
                      <span className="whitespace-nowrap">{navLabel(cat.id)}</span>
                      <ChevronDown className={`h-3 w-3 text-zinc-600 transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`} />
                      {isActive && <span className="absolute inset-x-3 -bottom-px h-px bg-indigo-500" aria-hidden="true" />}
                    </Link>

                    {isOpen && (
                      <div className="absolute left-0 top-full z-50 -mt-1 w-[34rem] pt-1 animate-in">
                        <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 shadow-xl">
                          <div className="grid max-h-[26rem] grid-cols-2 gap-px overflow-y-auto p-1.5">
                            {tools.map((tool) => (
                              <Link prefetch={false}
                                key={tool.id}
                                href={tool.path}
                                className="group flex items-start gap-2.5 rounded-md p-2 transition-colors hover:bg-zinc-900"
                              >
                                <span className="mt-0.5 text-zinc-500 transition-colors group-hover:text-indigo-400">
                                  <ToolIcon name={tool.icon} className="h-4 w-4" />
                                </span>
                                <span className="min-w-0">
                                  <span className="block truncate text-[13px] font-medium text-zinc-100">
                                    {lang === 'es' ? tool.nameEs : tool.name}
                                  </span>
                                  <span className="line-clamp-1 text-xs text-zinc-500">
                                    {lang === 'es' ? tool.descriptionEs : tool.description}
                                  </span>
                                </span>
                              </Link>
                            ))}
                          </div>
                          <Link prefetch={false}
                            href={`/${cat.id}`}
                            className="flex items-center justify-between border-t border-zinc-850 px-4 py-2.5 text-xs text-zinc-400 transition-colors hover:text-zinc-50"
                          >
                            <span>{lang === 'es' ? cat.titleEs : cat.title}</span>
                            <span className="font-mono text-[11px] text-zinc-600">{tools.length} {lang === 'es' ? 'herramientas' : 'tools'} →</span>
                          </Link>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>
          </div>

          {/* Right actions */}
          <div className="flex shrink-0 items-center gap-1">
            {/* Search */}
            <button
              onClick={() => setIsCommandOpen(true)}
              suppressHydrationWarning
              className="hidden h-8 items-center gap-2 rounded-md border border-zinc-800 bg-zinc-950 pl-2.5 pr-1.5 text-xs text-zinc-500 transition-colors hover:border-zinc-700 hover:text-zinc-300 cursor-pointer sm:flex xl:w-56"
              aria-label={t('nav.search')}
            >
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden flex-1 text-left xl:inline">{t('nav.search')}</span>
              <kbd className="kbd">⌘K</kbd>
            </button>
            <button
              onClick={() => setIsCommandOpen(true)}
              className="btn btn-ghost btn-icon h-8 w-8 sm:hidden"
              aria-label={t('nav.search')}
            >
              <Search className="h-4 w-4" />
            </button>

            <span className="mx-1 hidden h-4 w-px bg-zinc-800 md:block" aria-hidden="true" />

            {/* History */}
            <button
              onClick={() => setIsHistoryOpen(true)}
              suppressHydrationWarning
              className="btn btn-ghost btn-icon hidden h-8 w-8 md:inline-flex"
              title={lang === 'es' ? 'Historial' : 'History'}
              aria-label={lang === 'es' ? 'Historial' : 'History'}
            >
              <Clock className="h-4 w-4" strokeWidth={1.75} />
            </button>

            <ThemeToggle />

            {/* Language */}
            <div className="flex h-8 items-center rounded-md px-1 font-mono text-[11px]" suppressHydrationWarning role="group" aria-label="Language">
              {(['en', 'es'] as const).map((code, i) => (
                <React.Fragment key={code}>
                  {i === 1 && <span className="px-0.5 text-zinc-700">/</span>}
                  <button
                    onClick={() => setLang(code)}
                    suppressHydrationWarning
                    aria-pressed={lang === code}
                    className={`px-1 py-1 uppercase transition-colors cursor-pointer ${
                      lang === code ? 'text-zinc-50' : 'text-zinc-500 hover:text-zinc-200'
                    }`}
                    title={code === 'en' ? 'Switch to English' : 'Cambiar a Español'}
                  >
                    {code}
                  </button>
                </React.Fragment>
              ))}
            </div>

            <div className="hidden 2xl:flex shrink-0">
              <PwaInstallButton />
            </div>

            {/* Screen Recorder quick launch */}
            <Link prefetch={false}
              href="/video/screen-recorder"
              className="btn btn-primary ml-1 hidden h-8 px-3 text-xs xl:inline-flex"
              title={t('nav.screenRecord')}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-white/90" aria-hidden="true" />
              {t('nav.screenRecord')}
            </Link>

            {/* Mobile menu */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="btn btn-ghost btn-icon h-8 w-8 lg:hidden"
              aria-label="Menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="max-h-[calc(100dvh-3.5rem)] overflow-y-auto border-t border-zinc-850 bg-zinc-950 px-4 pb-8 pt-4 lg:hidden animate-in">
            <div className="mb-4 grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  setIsHistoryOpen(true);
                }}
                className="btn btn-secondary h-10"
              >
                <Clock className="h-4 w-4" strokeWidth={1.75} />
                {lang === 'es' ? 'Historial' : 'History'}
              </button>
              <Link prefetch={false} href="/video/screen-recorder" onClick={() => setMobileMenuOpen(false)} className="btn btn-primary h-10">
                <MonitorPlay className="h-4 w-4" strokeWidth={1.75} />
                {t('nav.screenRecord')}
              </Link>
            </div>

            <div className="mb-4">
              <PwaInstallButton className="w-full justify-center py-2.5 text-xs" />
            </div>

            <button
              onClick={() => {
                setMobileMenuOpen(false);
                setIsCommandOpen(true);
              }}
              className="mb-6 flex h-11 w-full items-center gap-2.5 rounded-lg border border-zinc-800 px-3 text-sm text-zinc-500 cursor-pointer"
            >
              <Search className="h-4 w-4" />
              <span>{lang === 'es' ? `Buscar en ${TOOLS.length} herramientas` : `Search ${TOOLS.length} tools`}</span>
            </button>

            <div className="divide-y divide-zinc-850 border-y border-zinc-850">
              {CATEGORIES.map((cat) => {
                const tools = getToolsByCategory(cat.id);
                const isExpanded = expandedCategory === cat.id;

                return (
                  <div key={cat.id}>
                    <button
                      onClick={() => setExpandedCategory(isExpanded ? null : cat.id)}
                      aria-expanded={isExpanded}
                      className="flex w-full items-center justify-between py-3.5 text-left text-sm font-medium text-zinc-100 cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5">
                        <CategoryIcon category={cat.id} className="h-4 w-4 text-zinc-500" />
                        {lang === 'es' ? cat.titleEs : cat.title}
                        <span className="font-mono text-[11px] font-normal text-zinc-600">{tools.length}</span>
                      </span>
                      <ChevronDown className={`h-4 w-4 text-zinc-500 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} />
                    </button>

                    {isExpanded && (
                      <div className="grid grid-cols-1 gap-0.5 pb-3 sm:grid-cols-2">
                        {tools.map((tool) => (
                          <Link prefetch={false}
                            key={tool.id}
                            href={tool.path}
                            onClick={() => setMobileMenuOpen(false)}
                            className="flex items-center gap-2.5 rounded-md px-2 py-2 text-[13px] text-zinc-300 transition-colors hover:bg-zinc-900 hover:text-zinc-50"
                          >
                            <ToolIcon name={tool.icon} className="h-3.5 w-3.5 text-zinc-500" />
                            <span className="truncate">{lang === 'es' ? tool.nameEs : tool.name}</span>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </header>

      {/* Global Command Palette */}
      {isCommandOpen && <CommandMenu isOpen={isCommandOpen} onClose={() => setIsCommandOpen(false)} />}

      {/* Local History Modal */}
      {isHistoryOpen && <HistoryModal isOpen={isHistoryOpen} onClose={() => setIsHistoryOpen(false)} />}
    </>
  );
}
