"use client";

import { useState } from "react";

type Reference = {
  title: string;
  description: string;
  excerpt: string;
  url: string;
  source: string;
};

type ReferenceSearchProps = {
  onInsert: (text: string) => void;
};

export default function ReferenceSearch({
  onInsert,
}: ReferenceSearchProps) {
  const [query, setQuery] = useState("");
  const [references, setReferences] = useState<Reference[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function searchReferences() {
    if (query.trim().length < 2) {
      setError("Masukkan minimal 2 karakter untuk mencari referensi.");
      setReferences([]);
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");
    setReferences([]);

    try {
      const response = await fetch(
        `/api/v1/references?query=${encodeURIComponent(query.trim())}`,
        {
          method: "GET",
          headers: { Accept: "application/json" },
          cache: "no-store",
        },
      );

      const body = await response.json();

      if (!response.ok) {
        throw new Error(
          body.detail ?? "Pencarian referensi gagal. Silakan coba kembali.",
        );
      }

      setReferences(body.data ?? []);

      if (!body.data?.length) {
        setMessage("Tidak ada referensi yang ditemukan.");
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat mencari referensi.",
      );
    } finally {
      setLoading(false);
    }
  }

  function insertReference(reference: Reference) {
    const text = [
      "",
      "Referensi Pengetahuan:",
      `Judul: ${reference.title}`,
      reference.description
        ? `Deskripsi: ${reference.description}`
        : "",
      `Sumber: ${reference.source}`,
      `URL: ${reference.url}`,
    ]
      .filter(Boolean)
      .join("\n");

    onInsert(text);
    setMessage(`Referensi "${reference.title}" ditambahkan ke catatan.`);
  }

  return (
    <section className="space-y-4 rounded-xl border border-indigo-200 bg-indigo-50/50 p-5">
      <div>
        <h3 className="text-base font-semibold text-slate-900">
          Referensi Pengetahuan
        </h3>
        <p className="mt-1 text-sm text-slate-600">
          Cari informasi pendukung dari Wikipedia dan tambahkan ke catatanmu.
        </p>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <label htmlFor="reference-query" className="sr-only">
          Kata kunci referensi
        </label>

        <input
          id="reference-query"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              void searchReferences();
            }
          }}
          placeholder="Contoh: Kriptografi"
          maxLength={100}
          className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-200"
        />

        <button
          type="button"
          onClick={() => void searchReferences()}
          disabled={loading || query.trim().length < 2}
          className="rounded-lg bg-indigo-700 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Mencari..." : "Cari Referensi"}
        </button>
      </div>

      {loading && (
        <p role="status" aria-live="polite" className="text-sm text-indigo-700">
          Sedang mengambil referensi dari Wikipedia...
        </p>
      )}

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {message && !error && !loading && (
        <p role="status" className="text-sm text-emerald-700">
          {message}
        </p>
      )}

      {references.length > 0 && (
        <div className="space-y-3">
          {references.map((reference) => (
            <article
              key={reference.title}
              className="rounded-lg border border-slate-200 bg-white p-4"
            >
              <h4 className="font-semibold text-slate-900">
                {reference.title}
              </h4>

              {reference.description && (
                <p className="mt-1 text-xs text-slate-500">
                  {reference.description}
                </p>
              )}

              {reference.excerpt && (
                <p className="mt-2 text-sm leading-relaxed text-slate-700">
                  {reference.excerpt.replace(/<[^>]*>/g, "")}
                </p>
              )}

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <a
                  href={reference.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-medium text-indigo-700 hover:underline"
                >
                  Baca sumber Wikipedia
                </a>

                <button
                  type="button"
                  onClick={() => insertReference(reference)}
                  className="rounded-lg border border-indigo-300 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50"
                >
                  Tambahkan ke Catatan
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}