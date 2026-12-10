import { Suspense } from "react";
import LatestItems from "@/components/LatestItems";
import KartuCuaca from "@/components/KartuCuaca";
import { daftarItemPublik } from "@/lib/layanan/item";

export default async function CatalogPage() {
  const { items, diambilPada } = await daftarItemPublik();
  const waktuDiambil = new Date(diambilPada).toLocaleTimeString("id-ID", {
    timeZone: "Asia/Jakarta",
  });

  return (
    <main id="content" className="flex-1 bg-slate-50 text-slate-900">
      <section className="mx-auto max-w-7xl py-2">
        <h1 className="text-3xl font-bold">Katalog Item</h1>
        <p className="mt-2 text-slate-600">
          Daftar item yang tersedia.
        </p>
        <p className="mt-2 text-sm text-slate-500">
          Data diambil pukul {waktuDiambil} WIB
        </p>
        <Suspense
          fallback={
            <p role="status" className="mt-4 text-sm text-slate-500">
              Memuat suhu kampus…
            </p>
          }
        >
          <KartuCuaca />
        </Suspense>
        <LatestItems items={items} />
      </section>
    </main>
  );
}
