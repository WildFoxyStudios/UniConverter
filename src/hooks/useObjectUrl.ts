'use client';

import { useCallback, useEffect, useState } from 'react';
import { ObjectUrlController } from '@/lib/browser/object-url';

export function useObjectUrl() {
  const [controller] = useState(() => new ObjectUrlController());
  const [url, setUrl] = useState<string | null>(null);

  const clear = useCallback(() => {
    controller.clear();
    setUrl(null);
  }, [controller]);

  const replace = useCallback((blob: Blob) => {
    const nextUrl = controller.replace(blob);
    setUrl(nextUrl);
    return nextUrl;
  }, [controller]);

  useEffect(() => clear, [clear]);

  return { url, replace, clear };
}
