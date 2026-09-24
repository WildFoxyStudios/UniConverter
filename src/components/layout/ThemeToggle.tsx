'use client';

import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '@/lib/theme/context';
import { useI18n } from '@/lib/i18n/context';

export function ThemeToggle({ className = '' }: { className?: string }) {
  const { theme, toggleTheme } = useTheme();
  const { lang } = useI18n();

  const isLight = theme === 'light';

  return (
    <button
      onClick={toggleTheme}
      type="button"
      className={`p-2 rounded-xl transition-all cursor-pointer touch-manipulation flex items-center justify-center shrink-0 ${
        isLight
          ? 'bg-slate-100 hover:bg-slate-200 border border-slate-200 text-indigo-600 hover:text-indigo-700'
          : 'bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 text-amber-400 hover:text-amber-300'
      } ${className}`}
      title={
        isLight
          ? lang === 'es'
            ? 'Cambiar a modo oscuro'
            : 'Switch to dark mode'
          : lang === 'es'
          ? 'Cambiar a modo claro'
          : 'Switch to light mode'
      }
      aria-label="Toggle Theme"
    >
      {isLight ? (
        <Moon className="w-4 h-4 transition-transform duration-200 hover:-rotate-12" />
      ) : (
        <Sun className="w-4 h-4 transition-transform duration-200 hover:rotate-45" />
      )}
    </button>
  );
}
