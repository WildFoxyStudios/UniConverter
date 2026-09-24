'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Film,
  Music,
  FileText,
  Repeat,
  Sparkles,
  Search,
  MonitorPlay,
  Menu,
  X,
  ChevronDown,
  ShieldCheck,
  Globe,
  Clock,
} from 'lucide-react';
import dynamic from 'next/dynamic';
import { CommandMenu } from './CommandMenu';
import { HistoryModal } from './HistoryModal';
import { CATEGORIES, getToolsByCategory, TOOLS } from '@/lib/tools-registry';
import { useI18n } from '@/lib/i18n/context';
import { AppIcon } from '@/components/shared/AppIcon';

const ThemeToggle = dynamic(
  () => import('./ThemeToggle').then((m) => m.ThemeToggle),
  {
    ssr: false,
    loading: () => (
      <div className="w-8 h-8 rounded-xl bg-zinc-900 border border-zinc-800 shrink-0" />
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

  return (
    <>
      <header suppressHydrationWarning className="sticky top-0 z-40 w-full backdrop-blur-xl bg-zinc-950/85 border-b border-zinc-800/80 transition-all">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 sm:gap-2.5 group shrink-0">
            <AppIcon className="w-9 h-9 sm:w-10 sm:h-10 group-hover:scale-105 transition-transform duration-200" />
            <div className="flex flex-col">
              <span className="font-extrabold text-base sm:text-lg text-white tracking-tight leading-none group-hover:text-indigo-300 transition-colors">
                Uni<span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-pink-400">Converter</span>
              </span>
              <span className="text-[9px] sm:text-[10px] text-zinc-400 font-medium tracking-wide">
                STUDIO
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-0.5 xl:gap-1.5 shrink-0">
            {CATEGORIES.map((cat) => {
              const tools = getToolsByCategory(cat.id);
              const isOpen = activeDropdown === cat.id;
              const catTitle = lang === 'es' ? cat.titleEs : cat.title;
              const shortTitle =
                cat.id === 'video'
                  ? 'Video'
                  : cat.id === 'audio'
                  ? 'Audio'
                  : cat.id === 'pdf'
                  ? 'PDF'
                  : cat.id === 'converters'
                  ? (lang === 'es' ? 'Conversores' : 'Converters')
                  : (lang === 'es' ? 'Utilidades' : 'Utilities');

              return (
                <div
                  key={cat.id}
                  className="relative"
                  onMouseEnter={() => setActiveDropdown(cat.id)}
                  onMouseLeave={() => setActiveDropdown(null)}
                >
                  <Link
                    href={`/${cat.id}`}
                    className={`flex items-center gap-1 xl:gap-1.5 px-2.5 xl:px-3.5 py-1.5 xl:py-2 rounded-xl text-xs xl:text-sm font-medium transition-all ${
                      pathname.startsWith(`/${cat.id}`)
                        ? 'text-white bg-zinc-800/80 shadow-sm'
                        : 'text-zinc-300 hover:text-white hover:bg-zinc-800/50'
                    }`}
                  >
                    {cat.id === 'video' && <Film className="w-3.5 h-3.5 xl:w-4 xl:h-4 text-purple-400 shrink-0" />}
                    {cat.id === 'audio' && <Music className="w-3.5 h-3.5 xl:w-4 xl:h-4 text-amber-400 shrink-0" />}
                    {cat.id === 'pdf' && <FileText className="w-3.5 h-3.5 xl:w-4 xl:h-4 text-rose-400 shrink-0" />}
                    {cat.id === 'converters' && <Repeat className="w-3.5 h-3.5 xl:w-4 xl:h-4 text-emerald-400 shrink-0" />}
                    {cat.id === 'utilities' && <Sparkles className="w-3.5 h-3.5 xl:w-4 xl:h-4 text-blue-400 shrink-0" />}
                    <span className="whitespace-nowrap">{shortTitle}</span>
                    <ChevronDown className="w-3 h-3 text-zinc-500 opacity-60 shrink-0" />
                  </Link>

                  {/* Dropdown Flyout */}
                  {isOpen && (
                    <div className="absolute top-full left-0 w-80 pt-2 animate-in fade-in slide-in-from-top-1 duration-150 z-50">
                      <div className="glass-panel rounded-2xl p-2 shadow-2xl border border-zinc-700/80 bg-zinc-950/95">
                        <div className="px-3 py-2 text-xs font-semibold uppercase tracking-wider text-zinc-400 border-b border-zinc-800/80 flex items-center justify-between">
                          <span>{catTitle}</span>
                          <span className="text-[10px] text-zinc-500">{tools.length} apps</span>
                        </div>
                        <div className="max-h-80 overflow-y-auto p-1 space-y-1">
                          {tools.map((tool) => (
                            <Link
                              key={tool.id}
                              href={tool.path}
                              className="flex items-center justify-between p-2 rounded-xl hover:bg-zinc-850/80 transition-colors group"
                            >
                              <div>
                                <div className="text-sm font-medium text-zinc-200 group-hover:text-white">
                                  {lang === 'es' ? tool.nameEs : tool.name}
                                </div>
                                <div className="text-xs text-zinc-400 line-clamp-1">
                                  {lang === 'es' ? tool.descriptionEs : tool.description}
                                </div>
                              </div>
                              {tool.badge && (
                                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-indigo-500/20 text-indigo-300">
                                  {tool.badge}
                                </span>
                              )}
                            </Link>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          {/* Right Action buttons */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* PWA Install Button (large screens) */}
            <div className="hidden 2xl:flex shrink-0">
              <PwaInstallButton />
            </div>

            {/* History Button (desktop) */}
            <button
              onClick={() => setIsHistoryOpen(true)}
              suppressHydrationWarning
              className="hidden md:flex p-2 rounded-xl text-zinc-400 hover:text-white bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 hover:border-zinc-700 transition shrink-0 cursor-pointer"
              title={lang === 'es' ? 'Historial de Conversiones' : 'Recent Conversions History'}
              aria-label="History"
            >
              <Clock className="w-4 h-4 text-zinc-300" />
            </button>

            {/* Theme Toggle (Light / Dark) */}
            <ThemeToggle />

            {/* Language Switcher Button (EN / ES) */}
            <div className="flex items-center bg-zinc-900 border border-zinc-800 rounded-xl p-0.5 text-xs font-semibold shrink-0" suppressHydrationWarning>
              <button
                onClick={() => setLang('en')}
                suppressHydrationWarning
                className={`px-1.5 sm:px-2 py-1 rounded-lg transition-colors cursor-pointer text-xs ${
                  lang === 'en' ? 'bg-indigo-600 text-white font-bold' : 'text-zinc-400 hover:text-white'
                }`}
                title="Switch to English"
              >
                EN
              </button>
              <button
                onClick={() => setLang('es')}
                suppressHydrationWarning
                className={`px-1.5 sm:px-2 py-1 rounded-lg transition-colors cursor-pointer text-xs ${
                  lang === 'es' ? 'bg-indigo-600 text-white font-bold' : 'text-zinc-400 hover:text-white'
                }`}
                title="Cambiar a Español"
              >
                ES
              </button>
            </div>

            {/* Command search button */}
            <button
              onClick={() => setIsCommandOpen(true)}
              suppressHydrationWarning
              className="flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 hover:border-zinc-700 text-zinc-400 hover:text-zinc-200 text-xs transition-colors shrink-0 cursor-pointer"
              aria-label="Search"
              title={t('nav.search')}
            >
              <Search className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
              <span className="hidden 2xl:inline">{t('nav.search')}</span>
              <kbd className="hidden sm:inline-block px-1.5 py-0.5 rounded text-[10px] font-mono bg-zinc-800 border border-zinc-700 text-zinc-400">
                ⌘K
              </kbd>
            </button>

            {/* Screen Recorder Quick Launch */}
            <Link
              href="/video/screen-recorder"
              className="hidden xl:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-medium text-xs shadow-md shadow-purple-600/20 transition-all shrink-0 cursor-pointer"
              title={t('nav.screenRecord')}
            >
              <MonitorPlay className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden 2xl:inline">{t('nav.screenRecord')}</span>
            </Link>

            {/* Mobile menu hamburger button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-xl text-zinc-400 hover:text-white bg-zinc-900 border border-zinc-800 shrink-0 cursor-pointer"
              aria-label="Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-zinc-800 bg-zinc-950/98 backdrop-blur-2xl px-4 py-5 space-y-4 max-h-[85vh] overflow-y-auto animate-in slide-in-from-top-2 duration-200">
            {/* Mobile Quick Action Toolbar */}
            <div className="grid grid-cols-2 gap-2 pb-2 border-b border-zinc-850">
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  setIsHistoryOpen(true);
                }}
                className="flex items-center justify-center gap-2 p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-semibold text-zinc-200 hover:text-white hover:bg-zinc-800 transition cursor-pointer"
              >
                <Clock className="w-4 h-4 text-indigo-400" />
                <span>{lang === 'es' ? 'Historial' : 'History'}</span>
              </button>

              <Link
                href="/video/screen-recorder"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-center gap-2 p-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-xs font-semibold text-white shadow-md shadow-purple-600/20 transition cursor-pointer"
              >
                <MonitorPlay className="w-4 h-4" />
                <span>{t('nav.screenRecord')}</span>
              </Link>
            </div>

            {/* Mobile PWA Install */}
            <div className="w-full">
              <PwaInstallButton className="w-full justify-center py-2.5 text-xs" />
            </div>

            {/* Mobile Search Button */}
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                setIsCommandOpen(true);
              }}
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 text-sm font-medium hover:border-zinc-700 transition cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <Search className="w-4 h-4 text-indigo-400" />
                <span>{lang === 'es' ? `Buscar entre las ${TOOLS.length} herramientas...` : `Search all ${TOOLS.length} tools...`}</span>
              </div>
              <kbd className="px-2 py-0.5 rounded text-[11px] font-mono bg-zinc-800 border border-zinc-700 text-zinc-400">
                ⌘K
              </kbd>
            </button>

            {/* Accordion Categories */}
            <div className="space-y-2">
              {CATEGORIES.map((cat) => {
                const tools = getToolsByCategory(cat.id);
                const isExpanded = expandedCategory === cat.id;

                return (
                  <div
                    key={cat.id}
                    className="border border-zinc-850 rounded-2xl overflow-hidden bg-zinc-900/40"
                  >
                    <button
                      onClick={() => setExpandedCategory(isExpanded ? null : cat.id)}
                      className="w-full flex items-center justify-between p-3.5 text-left text-sm font-semibold text-white hover:bg-zinc-800/50 transition cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5">
                        {cat.id === 'video' && <Film className="w-4 h-4 text-purple-400" />}
                        {cat.id === 'audio' && <Music className="w-4 h-4 text-amber-400" />}
                        {cat.id === 'pdf' && <FileText className="w-4 h-4 text-rose-400" />}
                        {cat.id === 'converters' && <Repeat className="w-4 h-4 text-emerald-400" />}
                        {cat.id === 'utilities' && <Sparkles className="w-4 h-4 text-blue-400" />}
                        <span>{lang === 'es' ? cat.titleEs : cat.title}</span>
                        <span className="text-[10px] text-zinc-500 font-normal">({tools.length})</span>
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-zinc-400 transition-transform duration-200 ${
                          isExpanded ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {isExpanded && (
                      <div className="p-2 pt-0 border-t border-zinc-800/40">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-2">
                          {tools.map((tool) => (
                            <Link
                              key={tool.id}
                              href={tool.path}
                              onClick={() => setMobileMenuOpen(false)}
                              className="flex items-center gap-2 p-2.5 rounded-xl text-xs font-medium text-zinc-300 hover:text-white hover:bg-zinc-800/80 transition-colors"
                            >
                              <div className="w-1.5 h-1.5 rounded-full bg-zinc-600" />
                              <span className="truncate">{lang === 'es' ? tool.nameEs : tool.name}</span>
                            </Link>
                          ))}
                        </div>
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
      <CommandMenu isOpen={isCommandOpen} onClose={() => setIsCommandOpen(false)} />

      {/* Local History Modal */}
      <HistoryModal isOpen={isHistoryOpen} onClose={() => setIsHistoryOpen(false)} />
    </>
  );
}
