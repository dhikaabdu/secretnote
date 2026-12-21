import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const ambilSesiMock = vi.hoisted(() => vi.fn());
const updateManyMock = vi.hoisted(() => vi.fn());
const findFirstMock = vi.hoisted(() => vi.fn());
const catatKejadianMock = vi.hoisted(() => vi.fn());

vi.mock("@/lib/dal", () => ({
  ambilSesi: ambilSesiMock,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    item: {
      updateMany: updateManyMock,
      findFirst: findFirstMock,
      deleteMany: vi.fn(),
    },
  },
}));

vi.mock("@/lib/kejadian", () => ({
  catatKejadian: catatKejadianMock,
}));

import { PATCH } from "@/app/api/v1/items/[id]/route";

const sesiBudi = {
  pengguna: { id: "u-budi", peran: "PENGGUNA" as const },
};
const sesiAdmin = {
  pengguna: { id: "u-admin", peran: "ADMIN" as const },
};

describe("PATCH item IDOR", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("tanpa sesi menghasilkan 401", async () => {
    ambilSesiMock.mockResolvedValue(null);
    const response = await PATCH(
      new Request("http://localhost/api/v1/items/11", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ judul: "Uji" }),
      }),
      { params: Promise.resolve({ id: "11" }) },
    );

    expect(response.status).toBe(401);
  });

  it("PENGGUNA Budi tidak dapat mengubah item Ani", async () => {
    ambilSesiMock.mockResolvedValue(sesiBudi);
    updateManyMock.mockResolvedValue({ count: 0 });

    const response = await PATCH(
      new Request("http://localhost/api/v1/items/11", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ judul: "Uji Budi" }),
      }),
      { params: Promise.resolve({ id: "11" }) },
    );

    expect(response.status).toBe(404);
    expect(updateManyMock).toHaveBeenCalledWith({
      where: { id: 11, pemilikId: "u-budi" },
      data: { judul: "Uji Budi" },
    });
  });

  it("ADMIN dapat mengubah item Ani", async () => {
    ambilSesiMock.mockResolvedValue(sesiAdmin);
    updateManyMock.mockResolvedValue({ count: 1 });
    findFirstMock.mockResolvedValue({
      id: 11,
      judul: "Uji Admin",
      pemilikId: "u-ani",
    });

    const response = await PATCH(
      new Request("http://localhost/api/v1/items/11", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ judul: "Uji Admin" }),
      }),
      { params: Promise.resolve({ id: "11" }) },
    );

    expect(response.status).toBe(200);
    expect(updateManyMock).toHaveBeenCalledWith({
      where: { id: 11 },
      data: { judul: "Uji Admin" },
    });
  });
});
