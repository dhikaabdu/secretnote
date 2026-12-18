import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const ambilSesiMock = vi.hoisted(() => vi.fn());
vi.mock("@/lib/dal", () => ({
  ambilSesi: ambilSesiMock,
}));

import { hapusItem } from "@/app/dasbor/actions";
import { buatDataUji, penggunaUji, prismaUji } from "../datauji";

function sesi(pengguna: typeof penggunaUji.A | typeof penggunaUji.B) {
  return {
    user: { id: pengguna.id, role: pengguna.peran },
    pengguna: { id: pengguna.id, peran: pengguna.peran },
  };
}

describe("Server Action hapusItem", () => {
  let itemId: number;

  beforeEach(async () => {
    ({ itemId } = await buatDataUji());
  });

  it.each([
    ["tanpa sesi", null, 1],
    ["pengguna lain B", sesi(penggunaUji.B), 1],
    ["pemilik A", sesi(penggunaUji.A), 0],
  ])("%s", async (_label, sesiUji, sisa) => {
    ambilSesiMock.mockResolvedValue(sesiUji);
    const formData = new FormData();
    formData.set("id", String(itemId));

    await hapusItem({ error: "" }, formData);

    const prisma = prismaUji();
    expect(
      await prisma.item.count({ where: { pemilikId: penggunaUji.A.id } }),
    ).toBe(sisa);
    await prisma.$disconnect();
  });
});
