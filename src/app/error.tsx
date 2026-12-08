'use client';

import { useEffect } from 'react';
import Link from 'next/link';

export default function GlobalError({
  error,
  reset,
}: Readonly<{
  error: Error & { digest?: string };
  reset: () => void;
}>) {
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      console.error(error);
    }
  }, [error]);

  return (
    <section className="mx-auto flex min-h-[55vh] max-w-2xl flex-col justify-center px-4 py-16 sm:px-6">
      <p className="eyebrow mb-4">Error{error.digest ? ` · ${error.digest}` : ''}</p>
      <h1 className="display text-4xl text-zinc-50 sm:text-5xl">This tool failed to load.</h1>
      <p role="alert" className="mt-4 max-w-lg text-sm leading-relaxed text-zinc-400">
        No files were uploaded and nothing left your device. Try again, or go back to the tool index.
        <span className="mt-1 block text-zinc-500">
          No pudimos cargar esta herramienta. No se ha subido ningún archivo.
        </span>
      </p>
      <div className="mt-8 flex flex-wrap gap-2">
        <button type="button" onClick={reset} className="btn btn-primary">
          Try again / Reintentar
        </button>
        <Link href="/" className="btn btn-secondary">
          All tools / Todas las herramientas
        </Link>
      </div>
    </section>
  );
}
