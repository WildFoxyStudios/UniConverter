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
      className={`btn btn-ghost btn-icon h-8 w-8 ${className}`}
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
      {isLight ? <Moon className="h-4 w-4" strokeWidth={1.75} /> : <Sun className="h-4 w-4" strokeWidth={1.75} />}
    </button>
  );
}
