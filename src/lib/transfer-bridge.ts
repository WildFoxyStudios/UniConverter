// In-Memory Transfer Bridge for chaining tools without re-uploading
// Zero external transfer; allows passing Blobs seamlessly between tool pages.

export interface TransferPayload {
  blob: Blob;
  fileName: string;
  sourceToolId: string;
  mimeType: string;
}

declare global {
  interface Window {
    __UNICONVERTER_TRANSFER_PAYLOAD__?: TransferPayload;
    __UNICOMBERTER_TRANSFER_PAYLOAD__?: TransferPayload;
  }
}

function getGlobal(): any {
  if (typeof window !== 'undefined') return window;
  if (typeof globalThis !== 'undefined') return globalThis;
  return null;
}

export function saveTransferPayload(blob: Blob, fileName: string, sourceToolId: string) {
  const g = getGlobal();
  if (!g) return;

  const payload: TransferPayload = {
    blob,
    fileName,
    sourceToolId,
    mimeType: blob.type || 'application/octet-stream',
  };

  g.__UNICONVERTER_TRANSFER_PAYLOAD__ = payload;
  g.__UNICOMBERTER_TRANSFER_PAYLOAD__ = payload;

  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(
        'uniconverter_bridge_meta',
        JSON.stringify({
          fileName,
          sourceToolId,
          size: blob.size,
          timestamp: Date.now(),
        })
      );
    }
  } catch {
    // sessionStorage quota or disabled
  }
}

export function getTransferPayload(): { file: File; sourceToolId: string } | null {
  const g = getGlobal();
  if (!g) return null;

  const payload = (g.__UNICONVERTER_TRANSFER_PAYLOAD__ || g.__UNICOMBERTER_TRANSFER_PAYLOAD__) as TransferPayload | undefined;
  if (!payload) return null;

  try {
    const file = new File([payload.blob], payload.fileName, {
      type: payload.mimeType,
      lastModified: Date.now(),
    });
    return {
      file,
      sourceToolId: payload.sourceToolId,
    };
  } catch (e) {
    console.warn('[UniConverter Bridge] Failed to convert blob to File:', e);
    return null;
  }
}

export function clearTransferPayload(): void {
  const g = getGlobal();
  if (!g) return;
  delete g.__UNICONVERTER_TRANSFER_PAYLOAD__;
  delete g.__UNICOMBERTER_TRANSFER_PAYLOAD__;
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem('uniconverter_bridge_meta');
      sessionStorage.removeItem('unicomberter_bridge_meta');
    }
  } catch {}
}
