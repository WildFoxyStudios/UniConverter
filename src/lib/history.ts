// Client-Side Private History Manager
// Stored strictly in browser localStorage - Never transmitted to any external server

export interface HistoryEntry {
  id: string;
  toolId: string;
  toolName: string;
  toolNameEs: string;
  category: 'video' | 'audio' | 'pdf' | 'converters' | 'utilities';
  fileName: string;
  originalSize?: number;
  resultSize: number;
  timestamp: number;
  path: string;
}

const STORAGE_KEY = 'uniconverter_local_history';
const LEGACY_STORAGE_KEY = 'unicomberter_local_history';
const MAX_HISTORY_ITEMS = 50;

function getStorage(): Storage | null {
  if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  if (typeof globalThis !== 'undefined' && (globalThis as unknown as { localStorage?: Storage }).localStorage) {
    return (globalThis as unknown as { localStorage: Storage }).localStorage;
  }
  return null;
}

export function getHistoryEntries(): HistoryEntry[] {
  const storage = getStorage();
  if (!storage) return [];
  try {
    const raw = storage.getItem(STORAGE_KEY) || storage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.warn('[UniConverter History] Read error:', e);
    return [];
  }
}

export function addHistoryEntry(
  item: Omit<HistoryEntry, 'id' | 'timestamp'>
): HistoryEntry {
  const newEntry: HistoryEntry = {
    ...item,
    id: `${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
    timestamp: Date.now(),
  };

  const storage = getStorage();
  if (!storage) return newEntry;

  try {
    const existing = getHistoryEntries();
    // Keep top MAX_HISTORY_ITEMS, newest first
    const updated = [newEntry, ...existing.filter((e) => e.fileName !== item.fileName || e.toolId !== item.toolId)].slice(
      0,
      MAX_HISTORY_ITEMS
    );
    storage.setItem(STORAGE_KEY, JSON.stringify(updated));
    // Dispatch custom event for reactive UI updates
    if (typeof window !== 'undefined' && window.dispatchEvent) {
      window.dispatchEvent(new CustomEvent('uniconverter:history-updated'));
      window.dispatchEvent(new CustomEvent('unicomberter:history-updated'));
    }
  } catch (e) {
    console.warn('[UniConverter History] Write error:', e);
  }

  return newEntry;
}

export function deleteHistoryEntry(id: string): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    const existing = getHistoryEntries();
    const updated = existing.filter((e) => e.id !== id);
    storage.setItem(STORAGE_KEY, JSON.stringify(updated));
    if (typeof window !== 'undefined' && window.dispatchEvent) {
      window.dispatchEvent(new CustomEvent('uniconverter:history-updated'));
      window.dispatchEvent(new CustomEvent('unicomberter:history-updated'));
    }
  } catch (e) {
    console.warn('[UniConverter History] Delete error:', e);
  }
}

export function clearHistory(): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.removeItem(STORAGE_KEY);
    storage.removeItem(LEGACY_STORAGE_KEY);
    if (typeof window !== 'undefined' && window.dispatchEvent) {
      window.dispatchEvent(new CustomEvent('uniconverter:history-updated'));
      window.dispatchEvent(new CustomEvent('unicomberter:history-updated'));
    }
  } catch (e) {
    console.warn('[UniConverter History] Clear error:', e);
  }
}

export function getHistoryStats() {
  const entries = getHistoryEntries();
  const totalFiles = entries.length;

  let totalBytesProcessed = 0;
  let totalBytesSaved = 0;

  for (const item of entries) {
    totalBytesProcessed += item.resultSize || 0;
    if (item.originalSize && item.originalSize > item.resultSize) {
      totalBytesSaved += item.originalSize - item.resultSize;
    }
  }

  return {
    totalFiles,
    totalBytesProcessed,
    totalBytesSaved,
  };
}
