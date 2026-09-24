export default function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-auto flex min-h-[40vh] max-w-xl flex-col items-center justify-center gap-3 px-6 text-center text-zinc-300"
    >
      <span aria-hidden="true" className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-400 border-t-transparent" />
      <p className="text-sm">Loading tool… / Cargando herramienta…</p>
      <span className="sr-only">Please wait</span>
    </div>
  );
}
