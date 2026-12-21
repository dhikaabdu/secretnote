import "server-only";

import { z } from "zod";

import { prisma } from "@/lib/prisma";

export const SkemaPencarianItem = z.object({
  q: z.string().trim().max(50).optional(),
});

export async function cariItem(q: string) {
  return prisma.item.findMany({
    where: {
      judul: {
        contains: q,
        mode: "insensitive",
      },
    },
    take: 50,
  });
}
