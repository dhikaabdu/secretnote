import { z } from "zod";

import { ambilSesi } from "@/lib/dal";
import { problemResponse } from "@/lib/api/problem-details";
import { cakupanItem } from "@/lib/otorisasi";
import { hapusItemMilik } from "@/lib/layanan/item";
import { prisma } from "@/lib/prisma";

type RouteContext = {
  params: Promise<{ id: string }>;
};

const SkemaId = z.coerce.number().int().positive();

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
  const id = parseId(rawId);
  if (id === null) {
    return problemResponse(request, 400, "Bad Request", "ID item tidak valid.");
  }

  const existing = await prisma.item.findFirst({
    where: { id, ...cakupanItem(sesi.pengguna) },
  });
  if (!existing) {
    return problemResponse(request, 404, "Not Found", "Item tidak ditemukan.");
  }

  const body = (await request.json()) as Record<string, unknown>;
  const item = await prisma.item.update({
    where: { id },
    data: body,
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
