"use client";

import { useEffect } from "react";

type CatalogErrorProps = {
  error: Error & { digest?: string };
  retry: () => void;
};

export default function CatalogError({
  error,
  retry,
}: CatalogErrorProps) {
  useEffect(() => {
    console.error("galat katalog", error.digest);
  }, [error]);

  return (
    <main
      id="content"
      role="alert"
      className="mx-auto max-w-7xl px-5 py-10 text-slate-900"
    >
      <h1 className="text-2xl font-bold">Katalog gagal dimuat</h1>
      <p className="mt-2 text-slate-600">
        Periksa koneksi Anda, lalu coba lagi.
      </p>
      <button
        type="button"
        onClick={retry}
        className="mt-5 rounded-xl bg-indigo-700 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-800"
      >
        Coba lagi
      </button>
    </main>
  );
}
