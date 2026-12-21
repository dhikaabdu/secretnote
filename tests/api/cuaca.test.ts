import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/eksternal/cuaca", () => ({
  ambilCuaca: vi.fn(),
}));

import { ambilCuaca } from "@/lib/eksternal/cuaca";

const { GET } = await import("@/app/api/v1/cuaca/route");

const cuaca = {
  suhuC: 31.2,
  waktu: "2026-10-16T15:30",
};

describe("GET /api/v1/cuaca", () => {
  beforeEach(() => {
    vi.mocked(ambilCuaca).mockReset();
  });

  it("mengembalikan cuaca dengan Cache-Control no-store", async () => {
    vi.mocked(ambilCuaca).mockResolvedValue(cuaca);

    const response = await GET(
      new Request("http://localhost/api/v1/cuaca"),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    await expect(response.json()).resolves.toEqual(cuaca);
  });

  it("mengembalikan Problem Details 503 saat layanan cuaca gagal", async () => {
    vi.mocked(ambilCuaca).mockResolvedValue(null);

    const response = await GET(
      new Request("http://localhost/api/v1/cuaca"),
    );

    expect(response.status).toBe(503);
    expect(response.headers.get("content-type")).toContain(
      "application/problem+json",
    );
  });
});
