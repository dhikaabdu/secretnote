export default function CatalogLoading() {
  return (
    <main
      id="content"
      aria-busy="true"
      className="flex-1 bg-slate-50 text-slate-900"
    >
      <p className="sr-only">Memuat katalog…</p>
      <section
        aria-hidden="true"
        className="mx-auto max-w-7xl py-2"
      >
        <div className="animate-pulse">
          <div className="h-9 w-56 rounded bg-slate-200" />
          <div className="mt-3 h-4 w-64 rounded bg-slate-200" />
          <div className="mt-3 h-4 w-48 rounded bg-slate-200" />
          <div className="mt-4 h-4 w-80 rounded bg-slate-200" />
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, index) => (
              <div
                key={index}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="h-3 w-20 rounded bg-slate-200" />
                <div className="mt-3 h-6 w-40 rounded bg-slate-200" />
                <div className="mt-3 h-4 w-full rounded bg-slate-200" />
                <div className="mt-2 h-4 w-3/4 rounded bg-slate-200" />
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
