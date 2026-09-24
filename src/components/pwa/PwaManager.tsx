'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { Download, WifiOff } from 'lucide-react';
import { useI18n } from '@/lib/i18n/context';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface PwaContextType {
  isInstallable: boolean;
  isInstalled: boolean;
  isOnline: boolean;
  installApp: () => Promise<void>;
}

const PwaContext = createContext<PwaContextType>({
  isInstallable: false,
  isInstalled: false,
  isOnline: true,
  installApp: async () => {},
});

export function usePwa() {
  return useContext(PwaContext);
}

export function PwaProvider({ children }: { children: React.ReactNode }) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstallable, setIsInstallable] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const { lang } = useI18n();

  useEffect(() => {
    // Check initial online status
    if (typeof window !== 'undefined') {
      setIsOnline(navigator.onLine);

      const handleOnline = () => setIsOnline(true);
      const handleOffline = () => setIsOnline(false);

      window.addEventListener('online', handleOnline);
      window.addEventListener('offline', handleOffline);

      // Check if already running standalone
      if (
        window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as unknown as { standalone?: boolean }).standalone === true
      ) {
        setIsInstalled(true);
      }

      // Listen for PWA install prompt
      const handleBeforeInstall = (e: Event) => {
        e.preventDefault();
        setDeferredPrompt(e as BeforeInstallPromptEvent);
        setIsInstallable(true);
      };

      const handleAppInstalled = () => {
        setIsInstalled(true);
        setIsInstallable(false);
        setDeferredPrompt(null);
      };

      window.addEventListener('beforeinstallprompt', handleBeforeInstall);
      window.addEventListener('appinstalled', handleAppInstalled);

      // Register Service Worker in production only; cleanup in development
      if ('serviceWorker' in navigator) {
        if (process.env.NODE_ENV === 'production') {
          navigator.serviceWorker
            .register('/sw.js')
            .then((registration) => {
              console.log('[UniConverter SW] Registered successfully with scope:', registration.scope);
            })
            .catch((error) => {
              console.warn('[UniConverter SW] Registration failed:', error);
            });
        } else {
          // In development mode, unregister active service workers and clear caches to prevent stale SSR mismatch
          navigator.serviceWorker.getRegistrations().then((registrations) => {
            for (const registration of registrations) {
              registration.unregister().then((success) => {
                if (success) {
                  console.log('[UniConverter SW] Unregistered development service worker');
                }
              });
            }
          });
          if ('caches' in window) {
            caches.keys().then((keys) => {
              for (const key of keys) {
                caches.delete(key);
              }
            });
          }
        }
      }

      return () => {
        window.removeEventListener('online', handleOnline);
        window.removeEventListener('offline', handleOffline);
        window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
        window.removeEventListener('appinstalled', handleAppInstalled);
      };
    }
  }, []);

  const installApp = async () => {
    if (!deferredPrompt) return;
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setIsInstalled(true);
        setIsInstallable(false);
      }
      setDeferredPrompt(null);
    } catch (err) {
      console.error('[UniConverter PWA] Install error:', err);
    }
  };

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <PwaContext.Provider value={{ isInstallable, isInstalled, isOnline, installApp }}>
      {children}
      {/* Offline Toast Notification */}
      {mounted && !isOnline && (
        <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 px-3 py-2 bg-amber-500/20 border border-amber-500/40 text-amber-300 rounded-xl backdrop-blur-md shadow-xl text-xs font-semibold animate-in slide-in-from-bottom-2">
          <WifiOff className="w-4 h-4 shrink-0 text-amber-400" />
          <span>
            {lang === 'es'
              ? 'Modo sin conexión activo • Todas las herramientas siguen funcionando'
              : 'Offline Mode Active • All tools remain functional'}
          </span>
        </div>
      )}
    </PwaContext.Provider>
  );
}

export function PwaInstallButton({ className = '' }: { className?: string }) {
  const { isInstallable, installApp } = usePwa();
  const { lang } = useI18n();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || !isInstallable) return null;

  return (
    <button
      onClick={installApp}
      className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-medium text-xs shadow-md shadow-emerald-600/20 transition-all cursor-pointer ${className}`}
      title={lang === 'es' ? 'Instalar UniConverter en tu dispositivo' : 'Install UniConverter on your device'}
    >
      <Download className="w-3.5 h-3.5" />
      <span>{lang === 'es' ? 'Instalar App' : 'Install App'}</span>
    </button>
  );
}
