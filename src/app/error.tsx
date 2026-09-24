'use client';

import { useEffect } from 'react';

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
    <section className="mx-auto flex min-h-[50vh] max-w-xl flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-sm font-medium text-indigo-300">UniConverter</p>
      <h1 className="text-2xl font-semibold text-white">Something went wrong</h1>
      <p role="alert" className="text-sm text-zinc-300">
        We could not load this tool. No files have been uploaded. / No pudimos cargar esta herramienta. No se ha subido ningún archivo.
      </p>
      <button
        type="button"
        onClick={reset}
        className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:ring-offset-2 focus:ring-offset-zinc-950"
      >
        Try again / Reintentar
      </button>
    </section>
  );
}
