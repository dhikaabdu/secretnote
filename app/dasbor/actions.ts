"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { ambilSesi } from "@/lib/dal";
import { boleh } from "@/lib/otorisasi";
import { buatItemMilik, hapusItemMilik } from "@/lib/layanan/item";

const SkemaItem = z.object({
  judul: z.string().trim().min(1, "Judul wajib diisi."),
  kategori: z.enum(["energi", "lingkungan", "kampus"]),
  deskripsi: z.string().trim().min(1, "Deskripsi wajib diisi."),
  tersedia: z.boolean().optional(),
});

export type StateItem = { error: string };

export async function buatItem(
  _state: StateItem,
  formData: FormData,
): Promise<StateItem> {
  const sesi = await ambilSesi();
  if (!sesi) return { error: "Sesi diperlukan." };

  if (!boleh(sesi.pengguna, "item:buat")) {
    return { error: "Anda tidak memiliki izin untuk membuat item." };
  }

  const hasil = SkemaItem.safeParse({
    judul: formData.get("judul"),
    kategori: formData.get("kategori"),
    deskripsi: formData.get("deskripsi"),
    tersedia: formData.get("tersedia") === "on",
  });

  if (!hasil.success) {
    return { error: hasil.error.issues[0]?.message ?? "Data item tidak valid." };
  }

  await buatItemMilik(sesi.pengguna, hasil.data);
  revalidatePath("/dasbor");
  return { error: "" };
}

export async function hapusItem(
  _state: StateItem,
  formData: FormData,
): Promise<StateItem> {
  const sesi = await ambilSesi();
  if (!sesi) return { error: "Sesi diperlukan." };

  const hasil = z.coerce
    .number()
    .int()
    .positive()
    .safeParse(formData.get("id"));

  if (!hasil.success) return { error: "ID item tidak valid." };

  const hasilHapus = await hapusItemMilik(sesi.pengguna, hasil.data);
  if (hasilHapus.count === 0) return { error: "Item tidak ditemukan." };

  revalidatePath("/dasbor");
  return { error: "" };
}
