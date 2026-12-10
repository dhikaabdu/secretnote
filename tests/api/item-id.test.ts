import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/prisma";

vi.mock("next/cache", () => ({
  revalidateTag: vi.fn(),
  cacheLife: vi.fn(),
  cacheTag: vi.fn(),
}));
vi.mock("server-only", () => ({}));

import { revalidateTag } from "next/cache";

const itemRoute = await import("@/app/api/v1/item/[id]/route");
const reviewRoute = await import("@/app/api/v1/item/[id]/ulasan/route");

let itemId: number;

function assertTestDatabase() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL tidak tersedia untuk tes API Item.");
  }

  const databaseName = decodeURIComponent(new URL(databaseUrl).pathname.slice(1));
  if (databaseName !== "produk_test") {
    throw new Error(
      `Tes API Item hanya boleh berjalan pada produk_test; database aktif: ${databaseName}.`,
    );
  }
}

function request(path: string, method = "GET", body?: string): Request {
  return new Request(`http://localhost${path}`, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body,
  });
}

function context(id: number | string) {
  return { params: Promise.resolve({ id: String(id) }) };
}

describe("API Item berdasarkan ID", () => {
  beforeEach(async () => {
    assertTestDatabase();
    vi.mocked(revalidateTag).mockClear();
    await prisma.ulasan.deleteMany();
    await prisma.item.deleteMany();

    const item = await prisma.item.create({
      data: {
        judul: "Item sintetis Modul 9",
        kategori: "energi",
        deskripsi: "Data sintetis untuk uji API Item.",
      },
    });
    itemId = item.id;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("GET mengembalikan Item yang ditemukan", async () => {
    const response = await itemRoute.GET(
      request(`/api/v1/item/${itemId}`),
      context(itemId),
    );

    expect(response.status).toBe(200);
    expect((await response.json()).data).toMatchObject({
      id: itemId,
      judul: "Item sintetis Modul 9",
      kategori: "energi",
      ulasan: [],
    });
  });

  it("GET mengembalikan 404 untuk Item yang tidak ditemukan", async () => {
    const response = await itemRoute.GET(
      request("/api/v1/item/2147483000"),
      context(2147483000),
    );

    expect(response.status).toBe(404);
    expect(response.headers.get("content-type")).toContain(
      "application/problem+json",
    );
  });

  it("GET mengembalikan 400 untuk ID yang tidak valid", async () => {
    const response = await itemRoute.GET(
      request("/api/v1/item/bukan-id"),
      context("bukan-id"),
    );

    expect(response.status).toBe(400);
    expect(response.headers.get("content-type")).toContain(
      "application/problem+json",
    );
  });

  it("PATCH memperbarui Item dan memvalidasi ulang cache", async () => {
    const response = await itemRoute.PATCH(
      request(
        `/api/v1/item/${itemId}`,
        "PATCH",
        JSON.stringify({ tersedia: false }),
      ),
      context(itemId),
    );

    expect(response.status).toBe(200);
    expect((await response.json()).data.tersedia).toBe(false);
    expect(revalidateTag).toHaveBeenCalledOnce();
    expect(revalidateTag).toHaveBeenCalledWith("item", "max");
  });

  it("PATCH mengembalikan 422 untuk kategori yang tidak valid tanpa invalidasi", async () => {
    const response = await itemRoute.PATCH(
      request(
        `/api/v1/item/${itemId}`,
        "PATCH",
        JSON.stringify({ kategori: "tidak-valid" }),
      ),
      context(itemId),
    );

    expect(response.status).toBe(422);
    expect(response.headers.get("content-type")).toContain(
      "application/problem+json",
    );
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("DELETE menghapus Item, mengembalikan 204, lalu GET mengembalikan 404", async () => {
    const response = await itemRoute.DELETE(
      request(`/api/v1/item/${itemId}`, "DELETE"),
      context(itemId),
    );

    expect(response.status).toBe(204);
    expect(await response.text()).toBe("");
    expect(revalidateTag).toHaveBeenCalledWith("item", "max");

    const missingResponse = await itemRoute.GET(
      request(`/api/v1/item/${itemId}`),
      context(itemId),
    );
    expect(missingResponse.status).toBe(404);
  });

  it("DELETE mengembalikan 404 untuk Item yang tidak ditemukan", async () => {
    const response = await itemRoute.DELETE(
      request("/api/v1/item/2147483000", "DELETE"),
      context(2147483000),
    );

    expect(response.status).toBe(404);
    expect(response.headers.get("content-type")).toContain(
      "application/problem+json",
    );
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("DELETE mengembalikan 409 jika Item masih memiliki ulasan", async () => {
    await prisma.ulasan.create({
      data: {
        nama: "Pengulas sintetis",
        nilai: 5,
        komentar: "Ulasan untuk menguji konflik relasi.",
        itemId,
      },
    });

    const response = await itemRoute.DELETE(
      request(`/api/v1/item/${itemId}`, "DELETE"),
      context(itemId),
    );

    expect(response.status).toBe(409);
    expect(response.headers.get("content-type")).toContain(
      "application/problem+json",
    );
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("GET ulasan mengembalikan daftar relasi dan 404 untuk Item yang tidak ada", async () => {
    await prisma.ulasan.create({
      data: {
        nama: "Pengulas sintetis",
        nilai: 5,
        komentar: "Ulasan sintetis.",
        itemId,
      },
    });

    const found = await reviewRoute.GET(
      request(`/api/v1/item/${itemId}/ulasan`),
      context(itemId),
    );
    const missing = await reviewRoute.GET(
      request("/api/v1/item/2147483000/ulasan"),
      context(2147483000),
    );

    expect(found.status).toBe(200);
    expect((await found.json()).data).toMatchObject([
      { itemId, nama: "Pengulas sintetis", nilai: 5 },
    ]);
    expect(missing.status).toBe(404);
  });
});
