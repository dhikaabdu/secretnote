import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import type { Kategori } from "@/generated/prisma/client";
import {
  boleh,
  cakupanItem,
  type Pengguna,
} from "@/lib/otorisasi";

export async function daftarItemPublik() {
  "use cache";
  cacheLife("hours");
  cacheTag("item");

  const items = await prisma.item.findMany({
    orderBy: { id: "asc" },
  });

  return {
    items,
    diambilPada: new Date().toISOString(),
  };
}

export async function daftarItemMilik(pengguna: Pengguna) {
  return prisma.item.findMany({
    where: cakupanItem(pengguna),
    orderBy: { id: "asc" },
  });
}

export async function hapusItemMilik(pengguna: Pengguna, id: number) {
  return prisma.item.deleteMany({
    where: {
      id,
      ...cakupanItem(pengguna),
    },
  });
}

export type DataItemMilik = {
  judul: string;
  kategori: Kategori;
  deskripsi: string;
  tersedia?: boolean;
  gambar?: string | null;
};

export async function buatItemMilik(
  pengguna: Pengguna,
  data: DataItemMilik,
) {
  if (!boleh(pengguna, "item:buat")) {
    throw new Error("Pengguna tidak boleh membuat item.");
  }

  return prisma.item.create({
    data: {
      ...data,
      pemilikId: pengguna.id,
    },
  });
}
