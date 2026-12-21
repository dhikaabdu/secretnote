import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const ambilSesiMock = vi.hoisted(() => vi.fn());
vi.mock("@/lib/dal", () => ({
  ambilSesi: ambilSesiMock,
}));

import { DELETE, PATCH } from "@/app/api/v1/items/[id]/route";
import { GET as getPengguna } from "@/app/api/v1/pengguna/route";
import { buatDataUji, penggunaUji } from "../datauji";

function sesi(pengguna: typeof penggunaUji.A | typeof penggunaUji.B | typeof penggunaUji.ADMIN) {
  return {
    user: { id: pengguna.id, role: pengguna.peran },
    pengguna: { id: pengguna.id, peran: pengguna.peran },
  };
}

describe("akses item dan pengguna", () => {
  let itemId: number;

  beforeEach(async () => {
    ({ itemId } = await buatDataUji());
  });

  it.each([
    ["tanpa sesi", null, 401],
    ["pengguna lain B", sesi(penggunaUji.B), 404],
    ["pemilik A", sesi(penggunaUji.A), 204],
    ["ADMIN", sesi(penggunaUji.ADMIN), 204],
  ])("DELETE item: %s", async (_label, sesiUji, status) => {
    ambilSesiMock.mockResolvedValue(sesiUji);
    const response = await DELETE(
      new Request(`http://localhost/api/v1/items/${itemId}`, { method: "DELETE" }),
      { params: Promise.resolve({ id: String(itemId) }) },
    );
    expect(response.status).toBe(status);
  });

  it.each([
    ["pengguna lain B", sesi(penggunaUji.B), 404],
    ["pemilik A", sesi(penggunaUji.A), 200],
    ["ADMIN", sesi(penggunaUji.ADMIN), 200],
  ])("PATCH item: %s", async (_label, sesiUji, status) => {
    ambilSesiMock.mockResolvedValue(sesiUji);
    const response = await PATCH(
      new Request(`http://localhost/api/v1/items/${itemId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deskripsi: "Perubahan uji" }),
      }),
      { params: Promise.resolve({ id: String(itemId) }) },
    );
    expect(response.status).toBe(status);
  });

  it.each([
    ["tanpa sesi", null, 401],
    ["PENGGUNA A", sesi(penggunaUji.A), 403],
    ["ADMIN", sesi(penggunaUji.ADMIN), 200],
  ])("GET pengguna: %s", async (_label, sesiUji, status) => {
    ambilSesiMock.mockResolvedValue(sesiUji);
    const response = await getPengguna(
      new Request("http://localhost/api/v1/pengguna"),
    );
    expect(response.status).toBe(status);
  });
});
