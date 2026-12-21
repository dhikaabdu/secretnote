import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

export const penggunaUji = {
  A: {
    id: "uji-a",
    name: "Pengguna A",
    email: "a@contoh.test",
    peran: "PENGGUNA" as const,
  },
  B: {
    id: "uji-b",
    name: "Pengguna B",
    email: "b@contoh.test",
    peran: "PENGGUNA" as const,
  },
  ADMIN: {
    id: "uji-admin",
    name: "Administrator",
    email: "admin@contoh.test",
    peran: "ADMIN" as const,
  },
};

export function prismaUji() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL uji belum diatur.");

  const adapter = new PrismaPg({ connectionString });
  return new PrismaClient({ adapter });
}

export async function buatDataUji() {
  const prisma = prismaUji();

  await prisma.item.deleteMany({
    where: { pemilikId: { not: null } },
  });
  await prisma.user.deleteMany({
    where: { email: { endsWith: "@contoh.test" } },
  });
  await prisma.verification.deleteMany({
    where: { identifier: { endsWith: "@contoh.test" } },
  });

  for (const pengguna of [penggunaUji.A, penggunaUji.B, penggunaUji.ADMIN]) {
    await prisma.user.create({
      data: {
        id: pengguna.id,
        name: pengguna.name,
        email: pengguna.email,
        emailVerified: true,
        role: pengguna.peran,
      },
    });
  }

  const item = await prisma.item.create({
    data: {
      judul: "Item Uji A",
      kategori: "kampus",
      deskripsi: "Item milik pengguna A.",
      pemilikId: penggunaUji.A.id,
    },
  });

  await prisma.$disconnect();
  return { itemId: item.id };
}
