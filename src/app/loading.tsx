export default function Loading() {
  return (
    <div role="status" aria-live="polite" className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="animate-pulse">
        <div className="mb-6 h-3 w-40 rounded bg-zinc-900" />
        <div className="mb-3 h-8 w-72 max-w-full rounded bg-zinc-900" />
        <div className="mb-10 h-4 w-[28rem] max-w-full rounded bg-zinc-900" />
        <div className="h-64 w-full rounded-xl border border-dashed border-zinc-800" />
      </div>
      <p className="mt-6 font-mono text-[11px] text-zinc-500">Loading tool… / Cargando herramienta…</p>
      <span className="sr-only">Please wait</span>
    </div>
  );
}
