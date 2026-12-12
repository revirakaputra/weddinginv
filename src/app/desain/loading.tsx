export default function Loading() {
  return (
    <div className="paper min-h-screen" aria-busy="true">
      <div className="mx-auto max-w-7xl px-4 py-10">
        <p className="sr-only" role="status">Memuat… / Loading…</p>
        <div className="h-10 w-56 animate-pulse rounded-lg bg-ivory-200" />
        <ul className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => <li key={i} className="aspect-[4/6] animate-pulse rounded-2xl bg-ivory-200/80" />)}
        </ul>
      </div>
    </div>
  );
}
