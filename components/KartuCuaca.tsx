import { ambilCuaca } from "@/lib/eksternal/cuaca";

export default async function KartuCuaca() {
  const cuaca = await ambilCuaca();

  if (!cuaca) {
    return (
      <p
        role="status"
        className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900"
      >
        Data suhu kampus belum tersedia. Katalog tetap dapat digunakan.
      </p>
    );
  }

  const waktu = cuaca.waktu.slice(11, 16);

  return (
    <p className="mt-4 text-sm text-slate-600">
      Suhu di sekitar kampus: {cuaca.suhuC} °C (data pukul {waktu} WIB, sumber
      {" "}Open-Meteo)
    </p>
  );
}
