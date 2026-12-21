
import { Suspense } from "react";
import { sesiWajib } from "@/lib/dal";
import { daftarItemMilik } from "@/lib/layanan/item";
import FormHapusItem from "./form-hapus-item";
import FormTambahItem from "./form-tambah-item";

async function KontenDasbor() {
  const sesi = await sesiWajib();
  const items = await daftarItemMilik(sesi.pengguna);

  return (
    <>
      <section className="mt-6">
        <h2 className="mb-3 text-lg font-semibold">
          Tambah item
        </h2>
        <FormTambahItem />
      </section>

      <ul className="mt-6 space-y-3">
        {items.map((item) => (
          <li key={item.id} className="rounded border p-4">
            <p className="font-semibold">{item.judul}</p>
            <p className="text-sm text-slate-600">
              {item.deskripsi}
            </p>
            <div className="mt-3">
              <FormHapusItem id={item.id} />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function HalamanDasbor() {
  return (
    <main className="mx-auto max-w-4xl p-8">
      <h1 className="text-2xl font-bold">Dasbor</h1>

      <Suspense
        fallback={
          <p className="mt-6 text-sm text-slate-500">
            Memuat data dasbor...
          </p>
        }
      >
        <KontenDasbor />
      </Suspense>
    </main>
  );
}
