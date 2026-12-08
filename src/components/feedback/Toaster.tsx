'use client';

import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { dismissNotify, subscribeNotify, type NotifyItem } from '@/lib/ui/notify';

const ICON = {
  error: XCircle,
  warn: AlertTriangle,
  success: CheckCircle2,
  info: Info,
} as const;

const TONE = {
  error: 'text-rose-400',
  warn: 'text-amber-400',
  success: 'text-emerald-500',
  info: 'text-zinc-400',
} as const;

function Toast({ item }: { item: NotifyItem }) {
  const Icon = ICON[item.kind];
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!item.duration || paused) return;
    const t = window.setTimeout(() => dismissNotify(item.id), item.duration);
    return () => window.clearTimeout(t);
  }, [item.id, item.duration, paused]);

  return (
    <div
      role={item.kind === 'error' ? 'alert' : 'status'}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="pointer-events-auto flex w-full items-start gap-3 rounded-lg border border-zinc-800 bg-zinc-950 p-3.5 pr-2.5 shadow-xl animate-in"
    >
      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${TONE[item.kind]}`} strokeWidth={1.75} />
      <p className="min-w-0 flex-1 text-sm leading-snug text-zinc-100 break-words">{item.message}</p>
      <button
        type="button"
        onClick={() => dismissNotify(item.id)}
        aria-label="Dismiss"
        className="-my-1 rounded p-1 text-zinc-500 transition-colors hover:text-zinc-200 cursor-pointer"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export function Toaster() {
  const [items, setItems] = useState<NotifyItem[]>([]);
  useEffect(() => subscribeNotify(setItems), []);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-4 z-[60] flex flex-col items-end gap-2 sm:left-auto sm:right-6 sm:bottom-6 sm:w-96"
    >
      {items.map((item) => (
        <Toast key={item.id} item={item} />
      ))}
    </div>
  );
}
