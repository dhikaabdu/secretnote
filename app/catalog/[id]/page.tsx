import Link from "next/link";
import { notFound } from "next/navigation";
import { daftarItemPublik } from "@/lib/layanan/item";

export default async function CatalogItemPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: rawId } = await params;

  if (!/^[1-9]\d*$/.test(rawId)) {
    notFound();
  }

  const { items } = await daftarItemPublik();
  const item = items.find(({ id }) => id === Number(rawId));

  if (!item) {
    notFound();
  }

  return (
    <main id="content" className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <Link
        href="/catalog"
        className="text-sm font-semibold text-indigo-700 hover:underline"
      >
        ← Kembali ke katalog
      </Link>
      <article className="mt-6">
        <p className="text-sm font-medium text-indigo-700">{item.kategori}</p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">{item.judul}</h1>
        <p className="mt-4 leading-7 text-slate-600">{item.deskripsi}</p>
      </article>
    </main>
  );
}
