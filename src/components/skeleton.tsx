// Lo que se ve mientras llegan los datos: la forma de la pantalla, sin saltos al cargar.

export function Skeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-live="polite">
      <div className="flex flex-col gap-2">
        <div className="h-5 w-24 animate-pulse rounded-full bg-surface-2" />
        <div className="h-9 w-72 max-w-full animate-pulse rounded-full bg-surface-2" />
      </div>
      <div className="h-64 animate-pulse rounded-card bg-surface-2" />
      <span className="sr-only">Loading…</span>
    </div>
  );
}
