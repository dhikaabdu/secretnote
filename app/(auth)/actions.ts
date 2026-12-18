"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { isAPIError } from "better-auth/api";

import { auth } from "@/lib/auth";

export const SkemaDaftar = z.object({
  name: z.string().trim().min(1, "Nama wajib diisi."),
  email: z.email("Email tidak valid."),
  password: z
    .string()
    .min(8, "Kata sandi minimal 8 karakter.")
    .max(128, "Kata sandi maksimal 128 karakter."),
});

export const SkemaMasuk = SkemaDaftar.pick({
  email: true,
  password: true,
});

export type StateAksiAuth = {
  error: string;
};

const stateAwal: StateAksiAuth = { error: "" };

export async function daftar(
  _state: StateAksiAuth = stateAwal,
  formData?: FormData,
): Promise<StateAksiAuth> {
  void _state;
  if (!formData) return stateAwal;

  const hasil = SkemaDaftar.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!hasil.success) {
    return { error: hasil.error.issues[0]?.message ?? "Data pendaftaran tidak valid." };
  }

  try {
    await auth.api.signUpEmail({
      body: {
        name: hasil.data.name,
        email: hasil.data.email,
        password: hasil.data.password,
      },
      headers: await headers(),
    });
  } catch (error) {
    if (isAPIError(error)) {
      return { error: "Pendaftaran gagal." };
    }
    return { error: "Pendaftaran gagal." };
  }

  redirect("/dasbor");
}

export async function masuk(
  _state: StateAksiAuth = stateAwal,
  formData?: FormData,
): Promise<StateAksiAuth> {
  void _state;
  if (!formData) return stateAwal;

  const hasil = SkemaMasuk.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!hasil.success) {
    return { error: "Email atau kata sandi salah." };
  }

  try {
    await auth.api.signInEmail({
      body: {
        email: hasil.data.email,
        password: hasil.data.password,
      },
      headers: await headers(),
    });
  } catch (error) {
    if (isAPIError(error)) {
      return { error: "Email atau kata sandi salah." };
    }
    return { error: "Email atau kata sandi salah." };
  }

  redirect("/dasbor");
}

export async function keluar(): Promise<void> {
  await auth.api.signOut({
    headers: await headers(),
  });

  redirect("/masuk");
}
