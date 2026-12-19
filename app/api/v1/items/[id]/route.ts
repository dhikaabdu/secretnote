import { z } from "zod";

import { ambilSesi } from "@/lib/dal";
import { problemResponse } from "@/lib/api/problem-details";
import { cakupanItem } from "@/lib/otorisasi";
import { hapusItemMilik } from "@/lib/layanan/item";
import { prisma } from "@/lib/prisma";
import { catatKejadian } from "@/lib/kejadian";

type RouteContext = {
  params: Promise<{ id: string }>;
};

const SkemaId = z.coerce.number().int().positive();
const SkemaPatchItem = z.strictObject({
    judul: z.string().trim().min(1).optional(),
    kategori: z.enum(["energi", "lingkungan", "kampus"]).optional(),
    deskripsi: z.string().trim().min(1).optional(),
    tersedia: z.boolean().optional(),
    gambar: z.string().nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, "Setidaknya satu field harus diubah.");

function parseId(value: string) {
  const hasil = SkemaId.safeParse(value);
  return hasil.success ? hasil.data : null;
}

export async function GET(request: Request, { params }: RouteContext) {
  const sesi = await ambilSesi();
  if (!sesi) {
    return problemResponse(request, 401, "Unauthorized", "Sesi diperlukan.");
  }

  const { id: rawId } = await params;
  const id = parseId(rawId);
  if (id === null) {
    return problemResponse(request, 400, "Bad Request", "ID item tidak valid.");
  }

  const item = await prisma.item.findFirst({
    where: { id, ...cakupanItem(sesi.pengguna) },
  });

  if (!item) {
    return problemResponse(request, 404, "Not Found", "Item tidak ditemukan.");
  }

  return Response.json(item);
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const sesi = await ambilSesi();
  if (!sesi) {
    return problemResponse(request, 401, "Unauthorized", "Sesi diperlukan.");
  }

  const { id: rawId } = await params;
  const id = SkemaId.safeParse(rawId);
  if (!id.success) {
    return problemResponse(request, 422, "Unprocessable Entity", "ID item tidak valid.");
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return problemResponse(request, 422, "Unprocessable Entity", "JSON tidak valid.");
  }

  const data = SkemaPatchItem.safeParse(body);
  if (!data.success) {
    return problemResponse(request, 422, "Unprocessable Entity", "Data item tidak valid.");
  }

  const p = sesi.pengguna;
  const cakupan = p.peran === "ADMIN" ? {} : { pemilikId: p.id };
  const perubahan = await prisma.item.updateMany({
    where: { id: id.data, ...cakupan },
    data: data.data,
  });

  if (perubahan.count === 0) {
    catatKejadian("akses_ditolak", {
      userId: p.id,
      itemId: id.data,
      rute: "PATCH /api/v1/items/[id]",
    });
    return problemResponse(request, 404, "Not Found", "Item tidak ditemukan.");
  }

  const item = await prisma.item.findFirst({
    where: { id: id.data, ...cakupan },
  });

  return Response.json(item);
}

export async function DELETE(request: Request, { params }: RouteContext) {
  const sesi = await ambilSesi();
  if (!sesi) {
    return problemResponse(request, 401, "Unauthorized", "Sesi diperlukan.");
  }

  const { id: rawId } = await params;
  const id = parseId(rawId);
  if (id === null) {
    return problemResponse(request, 400, "Bad Request", "ID item tidak valid.");
  }

  const hasil = await hapusItemMilik(sesi.pengguna, id);
  if (hasil.count === 0) {
    return problemResponse(request, 404, "Not Found", "Item tidak ditemukan.");
  }

  return new Response(null, { status: 204 });
}
