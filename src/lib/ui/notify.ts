/**
 * Tiny in-app notification bus. Replaces blocking window.alert() calls with
 * non-modal toasts rendered by <Toaster />. Safe to call from anywhere on the
 * client, including outside React (engines, event handlers).
 */

export type NotifyKind = 'error' | 'warn' | 'success' | 'info';

export interface NotifyItem {
  id: number;
  kind: NotifyKind;
  message: string;
  /** Milliseconds before auto-dismiss. 0 keeps it until closed. */
  duration: number;
}

type Listener = (items: NotifyItem[]) => void;

let items: NotifyItem[] = [];
let nextId = 1;
const listeners = new Set<Listener>();
const MAX_VISIBLE = 4;

function emit() {
  for (const l of listeners) l(items);
}

export function subscribeNotify(listener: Listener): () => void {
  listeners.add(listener);
  listener(items);
  return () => {
    listeners.delete(listener);
  };
}

export function dismissNotify(id: number) {
  items = items.filter((i) => i.id !== id);
  emit();
}

/** Normalises anything thrown into a readable sentence. */
export function errorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === 'string') return err;
  try {
    return JSON.stringify(err);
  } catch {
    return String(err);
  }
}

function push(kind: NotifyKind, message: unknown, duration?: number) {
  const text = typeof message === 'string' ? message : errorMessage(message);
  // Collapse exact duplicates fired in quick succession.
  if (items.some((i) => i.message === text && i.kind === kind)) return;
  const item: NotifyItem = {
    id: nextId++,
    kind,
    message: text,
    duration: duration ?? (kind === 'error' ? 8000 : 5000),
  };
  items = [...items, item].slice(-MAX_VISIBLE);
  emit();
  if (typeof window === 'undefined') {
    // Server or test environment: keep a trace instead of rendering.
    console.warn(`[${kind}] ${text}`);
  }
}

export const notify = {
  error: (message: unknown, duration?: number) => push('error', message, duration),
  warn: (message: unknown, duration?: number) => push('warn', message, duration),
  success: (message: unknown, duration?: number) => push('success', message, duration),
  info: (message: unknown, duration?: number) => push('info', message, duration),
};

/** Picks the string for the language the user chose in the header (default English). */
export function localized(es: string, en: string): string {
  try {
    if (typeof window !== 'undefined' && window.localStorage.getItem('app_lang') === 'es') return es;
  } catch {
    // storage unavailable: fall through to English
  }
  return en;
}

/**
 * Reports a failed operation in the user's language, appending the underlying
 * reason when there is one.
 */
export function notifyFailure(es: string, en: string, err?: unknown) {
  const base = localized(es, en);
  const reason = err === undefined ? '' : errorMessage(err);
  notify.error(reason ? `${base} ${reason}` : base);
}

/** Validation or usage hint in the user's language. */
export function notifyHint(es: string, en: string) {
  notify.warn(localized(es, en));
}
