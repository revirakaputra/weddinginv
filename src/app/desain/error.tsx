"use client";

export default function CatalogError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="paper flex min-h-screen items-center justify-center px-5">
      <div className="card max-w-sm p-6 text-center">
        <p className="font-semibold text-ink">Katalog tidak dapat dimuat. / The catalog could not be loaded.</p>
        <button type="button" onClick={reset} className="btn-primary mt-4">Coba lagi / Try again</button>
      </div>
    </div>
  );
}
