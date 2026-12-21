import "server-only";

import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import type { Peran } from "@/lib/otorisasi";

export const ambilSesi = cache(async () => {
  const hasil = await auth.api.getSession({
    headers: await headers(),
  });

  if (!hasil) return null;

  const peran: Peran = hasil.user.role === "ADMIN" ? "ADMIN" : "PENGGUNA";

  return {
    ...hasil,
    pengguna: {
      id: hasil.user.id,
      peran,
    },
  };
});

export async function sesiWajib() {
  const sesi = await ambilSesi();

  if (!sesi) {
    redirect("/masuk");
  }

  return sesi;
}
